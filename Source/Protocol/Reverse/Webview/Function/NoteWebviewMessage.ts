/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/NoteWebviewMessage.ts: NoteWebviewMessage.
 *
 * @module Protocol/Reverse/Webview/Function/NoteWebviewMessage
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import WebviewKeyOf from "./WebviewKeyOf.js";

/** Records one delivered webview message on any matching mirror record. */

export default (
	State: ReverseState,

	Handle: string | number,
): void => {

	for (const Kind of ["panel", "view"] as const) {
		const Record = State.Webviews.Records.get(WebviewKeyOf(Kind, Handle));

		if (Record) Record.Messages += 1;
	}
};
