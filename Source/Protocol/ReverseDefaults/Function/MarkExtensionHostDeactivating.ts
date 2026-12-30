/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/MarkExtensionHostDeactivating.ts: records that the terminate frame was accepted by the RPC protocol.
 *
 * @module Protocol/ReverseDefaults/Function/MarkExtensionHostDeactivating
 */

import State from "../Value/State.js";

import TransitionLifecycle from "./TransitionLifecycle.js";

/** Records that the terminate frame was accepted by the RPC protocol. */
export default (): void => {

	State.LifecycleCell.TerminateSent = true;

	TransitionLifecycle("Deactivating");
};
