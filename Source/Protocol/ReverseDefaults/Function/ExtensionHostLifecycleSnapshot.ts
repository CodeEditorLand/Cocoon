/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/ExtensionHostLifecycleSnapshot.ts: returns the plain JSON lifecycle view.
 *
 * @module Protocol/ReverseDefaults/Function/ExtensionHostLifecycleSnapshot
 */

import type ExtensionHostLifecycleSnapshotShape from "../Interface/ExtensionHostLifecycleSnapshotShape.js";

import State from "../Value/State.js";

/** Returns the plain JSON lifecycle view (for the debug health snapshot). */
export default (): ExtensionHostLifecycleSnapshotShape => {

	return {
		Method: State.LifecycleCell.Method,

		PendingStorage: State.PendingStorageCalls,

		Previous: State.LifecycleCell.Previous,

		SessionID: State.LifecycleCell.SessionID,

		Since: State.LifecycleCell.Since,

		State: State.LifecycleCell.State,

		TerminateSent: State.LifecycleCell.TerminateSent,

		Transitions: State.LifecycleCell.Transitions,
	};
};
