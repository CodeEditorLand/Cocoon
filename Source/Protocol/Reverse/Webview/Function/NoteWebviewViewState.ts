/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/NoteWebviewViewState.ts: NoteWebviewViewState.
 *
 * @module Protocol/Reverse/Webview/Function/NoteWebviewViewState
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import EnsureWebviewRecord from "./EnsureWebviewRecord.js";

/** Records a view-state/visibility update for a panel or view. */

export default (
	State: ReverseState,

	Handle: string | number,

	Input: {
		Kind: "panel" | "view";

		ViewID?: string | undefined;

		Visible: boolean;

		Active: boolean;

		Position: number;
	},
): void => {

	const Record = EnsureWebviewRecord(State, Handle, Input.Kind);

	Record.Visible = Input.Visible;

	Record.Active = Input.Active;

	Record.Position = Input.Position;

	if (Input.ViewID !== undefined) Record.ViewID = Input.ViewID;
};
