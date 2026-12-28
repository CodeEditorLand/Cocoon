/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/NoteWebviewDisposed.ts: NoteWebviewDisposed.
 *
 * @module Protocol/Reverse/Webview/Function/NoteWebviewDisposed
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import EnsureWebviewRecord from "./EnsureWebviewRecord.js";

/** Marks a panel or view disposed (idempotent). */

export default (
	State: ReverseState,

	Handle: string | number,

	IsView: boolean,
): void => {

	const Record = EnsureWebviewRecord(
		State,

		Handle,

		IsView ? "view" : "panel",
	);

	if (!Record.Disposed) {
		Record.Disposed = true;

		State.Webviews.Disposed += 1;
	}
};
