/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/NoteWebviewResolved.ts: NoteWebviewResolved.
 *
 * @module Protocol/Reverse/Webview/Function/NoteWebviewResolved
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import EnsureWebviewRecord from "./EnsureWebviewRecord.js";

/** Records a resolved view or deserialized panel. */

export default (
	State: ReverseState,

	Input: {
		Handle: string | number;

		Kind: "panel" | "view";

		ViewID?: string;

		ViewType?: string;

		Title?: string;

		State?: any;

		Position?: number;
	},
): void => {

	const Record = EnsureWebviewRecord(State, Input.Handle, Input.Kind);

	if (Input.ViewID !== undefined) Record.ViewID = Input.ViewID;

	if (Input.ViewType !== undefined) Record.ViewType = Input.ViewType;

	if (Input.Title !== undefined) Record.Title = Input.Title;

	if (Input.State !== undefined) Record.State = Input.State;

	if (typeof Input.Position === "number") {
		Record.Position = Input.Position;
	}

	Record.Disposed = false;

	State.Webviews.Resolved += 1;
};
