/**
 * # Cocoon/Test/OTLPBridge.test.ts: OTLP exporter retry and batching contract.
 *
 * @module Test/OTLPBridge
 *
 * ## Contract
 *
 * - A transient 5xx response requeues the batch and retries with backoff; a
 *   span captured while the retry is pending is coalesced into the next
 *   `resourceSpans` payload (two spans, one POST).
 * - A non-retryable 4xx disables export for the process, so later spans are
 *   not posted.
 * - `MUST` fail on any violation; no silent skip.
 *
 * ## Limits
 *
 * - Mocks `node:http`; no real collector is contacted.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import { DefaultPipe } from "@codeeditorland/common/Target/Function/TelemetryConfiguration.js";

const OriginalEnv = {
	Capture: process.env["Capture"],

	Emit: process.env["Emit"],

	NODE_ENV: process.env["NODE_ENV"],

	Pipe: process.env["Pipe"],
};

afterEach(() => {
	for (const Key of Object.keys(OriginalEnv) as Array<
		keyof typeof OriginalEnv
	>) {
		const Value = OriginalEnv[Key];

		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	vi.doUnmock("node:http");

	vi.doUnmock("node:https");
});

/** Install a fake HTTP module whose responses are driven by `Respond`. */
const MockHTTP = (
	Bodies: any[],

	Respond: (
		Attempt: number,

		Callback?: (Response: any) => void,
	) => { Status?: number } | undefined,
): void => {
	let Attempt = 0;

	const FakeRequest = (Options: any, Callback?: (Response: any) => void) => {
		const Handlers: Record<string, (Value?: any) => void> = {};

		const Request: any = {
			destroy: () => Handlers["error"]?.(new Error("destroyed")),

			end: () => {},

			on: (Event: string, Handler: (Value?: any) => void) => {
				Handlers[Event] = Handler;

				return Request;
			},

			write: (Body: string) => {
				Attempt += 1;

				Bodies.push({ Body: JSON.parse(Body), Options });

				const Reply = Respond(Attempt, Callback);

				if (Reply) {
					queueMicrotask(() =>
						Callback?.({
							resume: () => {},

							statusCode: Reply.Status,
						}),
					);
				}
			},
		};

		return Request;
	};

	vi.doMock("node:http", () => ({ request: FakeRequest }));

	vi.doMock("node:https", () => ({ request: FakeRequest }));
};

/** Import a fresh exporter module with telemetry enabled. */
const LoadBridge = async () => {
	process.env["NODE_ENV"] = "test";

	process.env["Emit"] = "true";

	process.env["Capture"] = "true";

	process.env["Pipe"] = DefaultPipe;

	vi.resetModules();

	return import("../Source/Telemetry/OTLPBridge.js");
};

describe("Cocoon OTLP exporter retry and batching", () => {
	it("requeues a transient failure and batches a span queued during backoff", async () => {
		const Bodies: any[] = [];

		MockHTTP(Bodies, (Attempt) =>
			Attempt === 1 ? { Status: 503 } : { Status: 200 },
		);

		const Bridge = await LoadBridge();

		Bridge.CaptureSpan("first", 1n, 2n, [["k", "v"]]);

		// Queued while the first request waits for its 100 ms retry timer.
		Bridge.CaptureSpan("second", 3n, 4n);

		await vi.waitFor(
			() => {
				expect(Bodies).toHaveLength(2);
			},

			{ timeout: 2_000 },
		);

		const FirstSpans = Bodies[0].Body.resourceSpans[0].scopeSpans[0].spans;

		expect(FirstSpans).toHaveLength(1);

		expect(FirstSpans[0].name).toBe("first");

		const RetriedSpans =
			Bodies[1].Body.resourceSpans[0].scopeSpans[0].spans;

		expect(RetriedSpans.map((Span: any) => Span.name)).toEqual([
			"first",

			"second",
		]);

		expect(RetriedSpans[0].traceId).toBe(RetriedSpans[1].traceId);
	});

	it("disables export after a non-retryable 4xx status", async () => {
		const Bodies: any[] = [];

		MockHTTP(Bodies, () => ({ Status: 400 }));

		const Bridge = await LoadBridge();

		Bridge.CaptureSpan("rejected", 1n, 2n);

		await vi.waitFor(
			() => {
				expect(Bodies).toHaveLength(1);
			},

			{ timeout: 2_000 },
		);

		Bridge.CaptureSpan("after-disable", 3n, 4n);

		await new Promise((Resolve) => setTimeout(Resolve, 150));

		expect(Bodies).toHaveLength(1);
	});

	it("refuses unknown land:* names while preserving external spans", async () => {
		const Bodies: any[] = [];

		MockHTTP(Bodies, () => ({ Status: 200 }));

		const Bridge = await LoadBridge();

		Bridge.CaptureSpan("land:unknown:event", 1n, 2n);

		Bridge.CaptureSpan("maincontext.$publicLog", 3n, 4n);

		await vi.waitFor(
			() => {
				expect(Bodies).toHaveLength(1);
			},

			{ timeout: 2_000 },
		);

		expect(
			Bodies[0].Body.resourceSpans[0].scopeSpans[0].spans.map(
				(Span: any) => Span.name,
			),
		).toEqual(["maincontext.$publicLog"]);
	});
});
