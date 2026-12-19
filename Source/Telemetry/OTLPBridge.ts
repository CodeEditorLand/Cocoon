/**
 * # Cocoon/Source/Telemetry/OTLPBridge.ts: fire-and-forget OTLP span exporter.
 *
 * @module Telemetry/OTLPBridge
 *
 * ## Contract
 *
 * - `CaptureSpan(Name, StartNano, EndNano, Attributes?) -> void`: POSTs one `resourceSpans` payload to `<Pipe>/v1/traces` via `node:http` or `node:https`.
 * - `WithSpan(Name, Body, Attributes?) -> Promise<Result>`: times `Body`, emits `<Name>` on success and `<Name>:error` with an `error` attribute on throw, then rethrows.
 * - `TraceIdentifier() -> string`: lazily generates and caches one 32-hex-character trace ID per process.
 * - `MUST NOT` emit when `NODE_ENV === "production"` or the `Emit` configuration flag is false (mechanism: early return folded by esbuild `define`).
 * - Disables export for the rest of the process on a non-2xx/undefined status, a request error, or a synchronous throw (mechanism: `OTLPAvailable = false`); `MUST NOT` retry.
 * - Status code MUST be `2` when `Name` contains `error`, else `1`.
 *
 * ## Limits
 *
 * - Does not batch, queue, retry, or flush pending spans on exit; request timeout is 200 ms and failures are swallowed.
 * - Does not re-enable export once disabled, and does not validate span IDs or timestamps.
 * - Does not guarantee delivery: the HTTP request is started and not awaited.
 * - `OTLPAvailable` starts from `Configuration.Emit`; there is no OTLP-specific enable flag.
 */

import * as NodeHTTP from "node:http";
import * as NodeHTTPS from "node:https";

import ReadConfiguration from "./PostHog/Configuration.js";

const Configuration = ReadConfiguration();

// `Configuration` has no `OTLPEnabled` field: the bridge was reading a name the
// config reader never produced, so `OTLPAvailable` was always `undefined` and
// OTLP export never ran. `Emit` is the real emission switch; `Pipe` is the real
// OTLP endpoint (default http://127.0.0.1:4318).
let OTLPAvailable = Configuration.Emit;

const RandomHex = (Bytes: number): string => {
	let Output = "";

	for (let Index = 0; Index < Bytes; Index = Index + 1) {
		Output =
			Output +
			Math.floor(Math.random() * 256)
				.toString(16)
				.padStart(2, "0");
	}

	return Output;
};

let TraceIdentifierCached: string | undefined;

export const TraceIdentifier = (): string => {
	if (!TraceIdentifierCached) TraceIdentifierCached = RandomHex(16);

	return TraceIdentifierCached;
};

const NowNano = (): bigint => {
	const Hr = process.hrtime();

	return BigInt(Hr[0]) * 1_000_000_000n + BigInt(Hr[1]);
};

export type SpanAttributes = ReadonlyArray<readonly [string, string]>;

export const CaptureSpan = (
	Name: string,

	StartNano: bigint,

	EndNano: bigint,

	Attributes: SpanAttributes = [],
): void => {
	// Build-time gate: esbuild folds `process.env.NODE_ENV` to the
	// literal `"production"` for prod, this comparison becomes
	// `"production" !== "production"` → `false` → early-return. Every
	// JSON.stringify / span payload below is then dead-coded in prod.
	if (process.env["NODE_ENV"] === "production") return;

	if (!OTLPAvailable) return;

	const SpanIdentifier = RandomHex(8);

	const TraceIdentifierResolved = TraceIdentifier();

	const StatusCode = Name.includes("error") ? 2 : 1;

	const AttributesPayload = Attributes.map(([Key, Value]) => ({
		key: Key,
		value: { stringValue: Value },
	}));

	const Payload = JSON.stringify({
		resourceSpans: [
			{
				resource: {
					attributes: [
						{
							key: "service.name",
							value: { stringValue: "land-editor-cocoon" },
						},
						{
							key: "service.version",
							value: { stringValue: "0.0.1" },
						},
						{
							key: "land.tier",
							value: { stringValue: "cocoon" },
						},
					],
				},
				scopeSpans: [
					{
						scope: { name: "land.cocoon", version: "1.0.0" },
						spans: [
							{
								attributes: AttributesPayload,
								endTimeUnixNano: EndNano.toString(),
								kind: 1,
								name: Name,
								spanId: SpanIdentifier,
								startTimeUnixNano: StartNano.toString(),
								status: { code: StatusCode },
								traceId: TraceIdentifierResolved,
							},
						],
					},
				],
			},
		],
	});

	try {
		const Address = new URL("/v1/traces", Configuration.Pipe);

		const HTTPModule = Address.protocol === "https:" ? NodeHTTPS : NodeHTTP;

		const Request = HTTPModule.request(
			{
				headers: {
					"Content-Length": Buffer.byteLength(Payload),
					"Content-Type": "application/json",
				},
				hostname: Address.hostname,
				method: "POST",
				path: Address.pathname,
				port:
					Address.port || (Address.protocol === "https:" ? 443 : 80),
				timeout: 200,
			},

			(Response) => {
				if (
					Response.statusCode === undefined ||
					Response.statusCode >= 300
				) {
					OTLPAvailable = false;
				}

				Response.resume();
			},
		);

		Request.on("error", () => {
			OTLPAvailable = false;
		});

		Request.on("timeout", () => {
			Request.destroy();
		});

		Request.write(Payload);

		Request.end();
	} catch {
		OTLPAvailable = false;
	}
};

/**
 * Convenience wrapper that times an async function and emits a span
 * named `Name` with the elapsed window. Same span ID is the parent of
 * any spans emitted by the body. Errors are swallowed - returns
 * `undefined` and stamps `error=true` on the span.
 */
export const WithSpan = async <Result>(
	Name: string,

	Body: () => Promise<Result>,

	Attributes: SpanAttributes = [],
): Promise<Result> => {
	const StartNano = NowNano();

	try {
		const Output = await Body();

		const EndNano = NowNano();

		CaptureSpan(Name, StartNano, EndNano, Attributes);

		return Output;
	} catch (Error) {
		const EndNano = NowNano();

		CaptureSpan(`${Name}:error`, StartNano, EndNano, [
			...Attributes,

			["error", String((Error as Error).message ?? Error)],
		]);

		throw Error;
	}
};

export default { CaptureSpan, TraceIdentifier, WithSpan };
