/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseWebviewMirror.ts: ReverseWebviewMirror.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseWebviewMirror
 */

import type ReverseWebviewRecord from "./ReverseWebviewRecord.js";

/** Per-dispatcher webview mirror (panels, views and their state). */

export default interface ReverseWebviewMirror {

	/** Records keyed by `<kind>:<handle>`. */
	readonly Records: Map<string, ReverseWebviewRecord>;

	/** Number of `$resolveWebviewView` / `$deserializeWebviewPanel` accepts. */
	Resolved: number;

	/** Number of distinct handles disposed. */
	Disposed: number;
}
