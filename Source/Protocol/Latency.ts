/**
 * # Cocoon/Source/Protocol/Latency.ts: bridge latency budgets and measurement.
 *
 * @module Protocol/Latency
 *
 * ## Contract
 *
 * - `LatencyBudgets`: declared per-path budgets in milliseconds:
 *   - `DispatchMs: 50` - one in-process `MainContext` handler call (p95);
 *   - `DriveDefaultMs: 300` - default `Drive` settle delay
 *     (`LAND_DRIVE_DELAY_MS` overrides it);
 *   - `RelayExecuteCommandMs: 5000`, `RelayProvideHoverMs: 5000`,
 *     `RelayProvideCompletionItemsMs: 5000` - one live HTTP/2 Relay round-trip
 *     to Mountain for the named method (generous loopback budget that still
 *     catches hangs/timeouts under shared CI load).
 * - `Measure(Fn) -> Promise<{ Result, Ms }>`: awaits `Fn` and returns the
 *   result with elapsed milliseconds (`performance.now()`).
 * - `MUST` keep budgets as data so `Test/Latency.test.ts` and docs read one
 *   table; no hidden per-call constants elsewhere.
 *
 * ## Limits
 *
 * - Measures wall-clock elapsed time in the current process; no histogram or
 *   cross-process tracing (the Relay integration gate exercises a local
 *   `node:http2` server, not Mountain).
 */

/** Declared latency budgets in milliseconds. */
export const LatencyBudgets = {

	DispatchMs: 50,

	DriveDefaultMs: 300,

	RelayExecuteCommandMs: 5000,

	RelayProvideCompletionItemsMs: 5000,

	RelayProvideHoverMs: 5000,
} as const;

/** Awaits `Fn` and reports its result plus elapsed milliseconds. */
export async function Measure<T>(
	Fn: () => T | Promise<T>,
): Promise<{ Result: T; Ms: number }> {

	const Start = performance.now();

	const Result = await Fn();

	return { Ms: performance.now() - Start, Result };
}
