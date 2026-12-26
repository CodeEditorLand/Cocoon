/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Interface/ExtensionHostLifecycleSnapshotShape.ts: plain JSON view of the current extension-host lifecycle.
 *
 * @module Protocol/ReverseDefaults/Interface/ExtensionHostLifecycleSnapshotShape
 */

import type ExtensionHostLifecycleState from "../Type/ExtensionHostLifecycleState.js";

/** Plain JSON view of the current extension-host lifecycle. */
export default interface ExtensionHostLifecycleSnapshotShape {

	readonly State: ExtensionHostLifecycleState;

	readonly Previous: ExtensionHostLifecycleState | null;

	readonly Method: string | null;

	readonly SessionID: string | null;

	readonly Since: number;

	readonly Transitions: number;

	readonly PendingStorage: number;

	readonly TerminateSent: boolean;
}
