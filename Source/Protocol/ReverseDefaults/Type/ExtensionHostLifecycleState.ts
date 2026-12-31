/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Type/ExtensionHostLifecycleState.ts: extension-host lifecycle states.
 *
 * @module Protocol/ReverseDefaults/Type/ExtensionHostLifecycleState
 */

/** Extension-host lifecycle states (Cocoon side of shutdown/reload). */
type TypeExtensionHostLifecycleState =
	| "Running"
	| "ShutdownRequested"
	| "Deactivating"
	| "Flushed"
	| "Exited"
	| "Reloading"
	| "Reattached";

export type { TypeExtensionHostLifecycleState as default };
