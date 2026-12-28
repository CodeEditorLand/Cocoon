/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Interface/LifecycleCell.ts: mutable lifecycle cell behind the snapshot.
 *
 * @module Protocol/ReverseDefaults/Interface/LifecycleCell
 */

import type ExtensionHostLifecycleState from "../Type/ExtensionHostLifecycleState.js";

/** Mutable lifecycle cell behind the snapshot. */
export default interface LifecycleCell {

	State: ExtensionHostLifecycleState;

	Previous: ExtensionHostLifecycleState | null;

	Method: string | null;

	SessionID: string | null;

	Since: number;

	Transitions: number;

	TerminateSent: boolean;
}
