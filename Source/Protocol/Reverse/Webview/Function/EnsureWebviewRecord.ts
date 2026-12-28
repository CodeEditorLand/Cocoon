/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/EnsureWebviewRecord.ts: EnsureWebviewRecord.
 *
 * @module Protocol/Reverse/Webview/Function/EnsureWebviewRecord
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import type ReverseWebviewRecord from "../../Contract/Interface/ReverseWebviewRecord.js";

import WebviewKeyOf from "./WebviewKeyOf.js";

/** Returns (creating on first use) the webview record for a handle. */

export default (
	State: ReverseState,

	Handle: string | number,

	Kind: "panel" | "view",
): ReverseWebviewRecord => {

	const Key = WebviewKeyOf(Kind, Handle);

	let Record = State.Webviews.Records.get(Key);

	if (!Record) {
		Record = {
			Active: false,

			Disposed: false,

			Handle,

			Kind,

			Messages: 0,

			Position: 0,

			Visible: false,
		};

		State.Webviews.Records.set(Key, Record);
	}

	return Record;
};
