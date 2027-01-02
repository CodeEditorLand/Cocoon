/**
 * # Cocoon/Test/Latency/Function/LatencyBudgets.ts: test body asserting the declared latency budget table.
 *
 * @module Test/Latency/Function/LatencyBudgets
 */

import { expect } from "vitest";

import LatencyBudgets from "../../../Source/Protocol/Latency/Value/LatencyBudgets.js";

/** Assert the single declared budget table read by the gate and docs. */
export default (): void => {
	expect(LatencyBudgets).toEqual({
		DispatchMs: 50,

		DriveDefaultMs: 0,

		RelayExecuteCommandMs: 5000,

		RelayProvideCompletionItemsMs: 5000,

		RelayProvideHoverMs: 5000,
	});
};
