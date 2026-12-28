/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Value/LifecycleTransitions.ts: legal transitions of the extension-host lifecycle state machine.
 *
 * @module Protocol/ReverseDefaults/Value/LifecycleTransitions
 */

import type ExtensionHostLifecycleState from "../Type/ExtensionHostLifecycleState.js";

/** Legal transitions of the extension-host lifecycle state machine. */
const LifecycleTransitions: Readonly<
	Record<ExtensionHostLifecycleState, readonly ExtensionHostLifecycleState[]>
> = {

	Deactivating: ["Flushed", "Exited"],

	Exited: ["Reattached", "Running"],

	Flushed: ["Exited"],

	Reattached: ["Running", "ShutdownRequested", "Reloading", "Exited"],

	Reloading: ["Deactivating", "Flushed", "Exited"],

	Running: ["ShutdownRequested", "Reloading", "Deactivating", "Exited"],

	ShutdownRequested: ["Deactivating", "Flushed", "Exited"],
};

export default LifecycleTransitions;
