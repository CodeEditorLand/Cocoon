/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/ResetExtensionHostLifecycle.ts: resets the lifecycle cell for a new protocol session.
 *
 * @module Protocol/ReverseDefaults/Function/ResetExtensionHostLifecycle
 */

import NewLifecycleCell from "./NewLifecycleCell.js";

import State from "../Value/State.js";

/** Resets the lifecycle cell to `Running` for a new protocol session. */
export default (): void => {

	State.LifecycleCell = NewLifecycleCell();
};
