/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/BeginExtensionHostTermination.ts: records a shutdown/reload request before the terminate frame is sent.
 *
 * @module Protocol/ReverseDefaults/Function/BeginExtensionHostTermination
 */

import type ExtensionHostLifecycleState from "../Type/ExtensionHostLifecycleState.js";

import State from "../Value/State.js";

import IsExtensionHostTerminating from "./IsExtensionHostTerminating.js";

import TransitionLifecycle from "./TransitionLifecycle.js";

/**
 * Records a shutdown/reload request before the terminate frame is sent.
 *
 * Returns `false` when the host is already terminating or has exited, so a
 * duplicate/retried notification is a no-op and never sends a second frame.
 */
export default (Method: string, SessionID?: string): boolean => {

	if (State.LifecycleCell.State === "Exited") return false;

	if (IsExtensionHostTerminating()) return false;

	if (
		!TransitionLifecycle(
			Method === "extensionHost.reload"
				? "Reloading"
				: ("ShutdownRequested" satisfies ExtensionHostLifecycleState),
		)
	)

		return false;

	State.LifecycleCell.Method = Method;

	State.LifecycleCell.SessionID =
		typeof SessionID === "string" && SessionID.length > 0
			? SessionID
			: null;

	State.LifecycleCell.TerminateSent = false;

	return true;
};
