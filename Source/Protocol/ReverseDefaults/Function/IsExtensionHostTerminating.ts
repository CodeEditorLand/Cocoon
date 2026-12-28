/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/IsExtensionHostTerminating.ts: whether a terminate frame was requested and the exit is still pending.
 *
 * @module Protocol/ReverseDefaults/Function/IsExtensionHostTerminating
 */

import State from "../Value/State.js";

/** Whether a terminate frame was requested and the exit is still pending. */
export default (): boolean => {

	const State_ = State.LifecycleCell.State;

	return (
		State_ === "ShutdownRequested" ||
		State_ === "Reloading" ||
		State_ === "Deactivating" ||
		State_ === "Flushed"
	);
};
