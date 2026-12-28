/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/MarkExtensionHostFlushed.ts: records that deactivation finished and storage was flushed.
 *
 * @module Protocol/ReverseDefaults/Function/MarkExtensionHostFlushed
 */

import TransitionLifecycle from "./TransitionLifecycle.js";

/** Records that deactivation finished and storage was flushed. */
export default (): void => {

	TransitionLifecycle("Flushed");
};
