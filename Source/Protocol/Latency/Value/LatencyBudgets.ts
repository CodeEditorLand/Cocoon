/**
 * # Cocoon/Source/Protocol/Latency/Value/LatencyBudgets.ts: declared latency budgets in milliseconds.
 *
 * @module Protocol/Latency/Value/LatencyBudgets
 */

/** Declared latency budgets in milliseconds. */
export default {

	DispatchMs: 50,

	// The vanilla extension host sends `Initialized`, then constructs
	// `ExtensionHostMain`/`RPCProtocol` and registers its `ExtHost*` actors
	// synchronously in the following microtask; upstream sends
	// `$initializeConfiguration` at that same point with no settle wait.
	// `LAND_DRIVE_DELAY_MS` remains the explicit diagnostic override.
	DriveDefaultMs: 0,

	RelayExecuteCommandMs: 5000,

	RelayProvideCompletionItemsMs: 5000,

	RelayProvideHoverMs: 5000,
} as const;
