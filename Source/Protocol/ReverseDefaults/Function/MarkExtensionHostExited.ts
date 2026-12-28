/**
 * # Cocoon/Source/Protocol/ReverseDefaults/Function/MarkExtensionHostExited.ts: records that the extension-host process is exiting.
 *
 * @module Protocol/ReverseDefaults/Function/MarkExtensionHostExited
 */

import TransitionLifecycle from "./TransitionLifecycle.js";

/** Records that the extension-host process is exiting. */
export default (): void => {

	TransitionLifecycle("Exited");
};
