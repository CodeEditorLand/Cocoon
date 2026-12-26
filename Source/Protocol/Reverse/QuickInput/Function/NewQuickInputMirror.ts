/**
 * # Cocoon/Source/Protocol/Reverse/QuickInput/Function/NewQuickInputMirror.ts: NewQuickInputMirror.
 *
 * @module Protocol/Reverse/QuickInput/Function/NewQuickInputMirror
 */

import type ReverseQuickInputMirror from "../../Contract/Interface/ReverseQuickInputMirror.js";

/** Creates an empty per-dispatcher quick-input mirror. */

export default (): ReverseQuickInputMirror => {

	return {
		ResolvedInputs: 0,

		ResolvedShows: 0,

		Sessions: new Map(),

		Validations: 0,
	};
};
