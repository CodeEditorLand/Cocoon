/**
 * # Cocoon/Source/Telemetry/OTLPBridge/Function/CaptureSpan.ts: POSTs one OTLP span.
 *
 * @module Telemetry/OTLPBridge/Function/CaptureSpan
 */

import * as NodeHTTP from "node:http";

import * as NodeHTTPS from "node:https";

import Configuration from "../Value/Configuration.js";

import State from "../Value/State.js";

import type SpanAttributes from "../Type/SpanAttributes.js";

import RandomHex from "./RandomHex.js";

import TraceIdentifier from "./TraceIdentifier.js";

/** POSTs one OTLP span to `<Pipe>/v1/traces` unless production or export was disabled. */
export default (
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

	if (!State.OTLPAvailable) return;

	const SpanIdentifier = RandomHex(8);

	const TraceIdentifierResolved = TraceIdentifier();

	const StatusCode = Name.includes("error") ? 2 : 1;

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
								attributes: Attributes.map(([Key, Value]) => ({
									key: Key,
									value: { stringValue: Value },
								})),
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
		const Base = Configuration.Pipe.endsWith("/")
			? Configuration.Pipe
			: `${Configuration.Pipe}/`;

		const Address = new URL("v1/traces", Base);

		const Request = (
			Address.protocol === "https:" ? NodeHTTPS : NodeHTTP
		).request(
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
					State.OTLPAvailable = false;
				}

				Response.resume();
			},
		);

		Request.on("error", () => {
			State.OTLPAvailable = false;
		});

		Request.on("timeout", () => {
			Request.destroy();
		});

		Request.write(Payload);

		Request.end();
	} catch {
		State.OTLPAvailable = false;
	}
};
