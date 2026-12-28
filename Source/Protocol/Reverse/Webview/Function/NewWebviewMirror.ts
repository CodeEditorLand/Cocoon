/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/NewWebviewMirror.ts: NewWebviewMirror.
 *
 * @module Protocol/Reverse/Webview/Function/NewWebviewMirror
 */

import type ReverseWebviewMirror from "../../Contract/Interface/ReverseWebviewMirror.js";

/** Creates an empty per-dispatcher webview mirror. */

export default (): ReverseWebviewMirror => {

	return {
		Disposed: 0,

		Records: new Map(),

		Resolved: 0,
	};
};
