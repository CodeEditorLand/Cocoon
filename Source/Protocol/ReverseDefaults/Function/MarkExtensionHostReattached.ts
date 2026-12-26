/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/MarkExtensionHostReattached.ts: records that a fresh session reattached after a reload.
 *
 * @module Protocol/ReverseDefaults/Function/MarkExtensionHostReattached
 */

import TransitionLifecycle from "./TransitionLifecycle.js";

/** Records that a fresh session reattached after a reload. */
export default (): void => {

	TransitionLifecycle("Reattached");
};
