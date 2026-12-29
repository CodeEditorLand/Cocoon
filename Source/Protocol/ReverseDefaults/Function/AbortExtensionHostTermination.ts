/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/AbortExtensionHostTermination.ts: reverts a shutdown/reload request whose terminate frame was not sent.
 *
 * @module Protocol/ReverseDefaults/Function/AbortExtensionHostTermination
 */

import { SystemClock } from "@codeeditorland/common/Target/Function/Clock.js";

import State from "../Value/State.js";

/** Reverts a shutdown/reload request whose terminate frame was not sent. */
export default (): void => {
	State.LifecycleCell.Previous = State.LifecycleCell.State;

	State.LifecycleCell.State = "Running";

	State.LifecycleCell.Method = null;

	State.LifecycleCell.SessionID = null;

	State.LifecycleCell.TerminateSent = false;

	State.LifecycleCell.Since = SystemClock.WallMillis();

	State.LifecycleCell.Transitions += 1;
};
