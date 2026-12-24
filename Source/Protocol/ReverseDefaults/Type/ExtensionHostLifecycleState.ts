/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Type/ExtensionHostLifecycleState.ts: extension-host lifecycle states.
 *
 * @module Protocol/ReverseDefaults/Type/ExtensionHostLifecycleState
 */

/** Extension-host lifecycle states (Cocoon side of shutdown/reload). */
type Type =
	| "Running"
	| "ShutdownRequested"
	| "Deactivating"
	| "Flushed"
	| "Exited"
	| "Reloading"
	| "Reattached";

export type { Type as default };
