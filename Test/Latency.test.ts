/**
 * # Cocoon/Test/Latency.test.ts: latency budget gate.
 *
 * @module Test/Latency
 *
 * ## Contract
 *
 * - `budgets are declared in one table`: `LatencyBudgets` equals
 *   `{ DispatchMs: 50, DriveDefaultMs: 0, RelayExecuteCommandMs: 5000,
 *   RelayProvideHoverMs: 5000, RelayProvideCompletionItemsMs: 5000 }`.
 * - `in-process MainContext dispatch stays within DispatchMs`: 200 calls to a
 *   registered `MainContext` handler measure p95 below `DispatchMs`.
 * - `Measure` reports monotonic uptime from the injected clock and ignores
 *   wall-clock jumps.
 * - `live HTTP/2 Relay calls stay within their budgets`: real `node:http2`
 *   server; `$executeCommand` (explicit Mountain route fixture),
 *   `$provideHover` and `$provideCompletionItems` each complete under their
 *   declared budget (one call each).
 * - `MUST` close every server and restore `process.env` after each test.
 *
 * ## Limits
 *
 * - Local loopback `node:http2` server, not Mountain; no cross-process
 *   histogram (single wall-clock elapsed per call).
 * - Budgets are generous enough for loaded CI machines; the gate catches
 *   order-of-magnitude regressions, not micro-jitter.
 *
 * The test bodies, environment guard, live server interface and route
 * fixture live in `Test/Latency/`; this module is the thin Vitest router
 * that registers them.
 */

import { afterEach, describe, it } from "vitest";

import LatencyBudgetsTest from "./Latency/Function/LatencyBudgets.js";

import LiveRelayTest from "./Latency/Function/LiveRelay.js";

import MainContextDispatchTest from "./Latency/Function/MainContextDispatch.js";

import MeasureTest from "./Latency/Function/Measure.js";

import ResetEnvironment from "./Latency/Function/ResetEnvironment.js";

afterEach(ResetEnvironment);

describe("Latency budget gate", () => {
	it("budgets are declared in one table", LatencyBudgetsTest);

	it(
		"Measure reports monotonic uptime and ignores wall-clock jumps",

		MeasureTest,
	);

	it(
		"in-process MainContext dispatch stays within DispatchMs",

		MainContextDispatchTest,
	);

	it(
		"live HTTP/2 Relay calls stay within their budgets",

		LiveRelayTest,

		30000,
	);
});
