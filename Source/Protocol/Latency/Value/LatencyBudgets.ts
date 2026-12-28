/**
 * # Cocoon/Source/Protocol/Latency/Value/LatencyBudgets.ts: declared latency budgets in milliseconds.
 *
 * @module Protocol/Latency/Value/LatencyBudgets
 */

/** Declared latency budgets in milliseconds. */
export default {

	DispatchMs: 50,

	DriveDefaultMs: 300,

	RelayExecuteCommandMs: 5000,

	RelayProvideCompletionItemsMs: 5000,

	RelayProvideHoverMs: 5000,
} as const;
