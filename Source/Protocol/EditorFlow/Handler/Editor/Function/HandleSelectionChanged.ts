/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleSelectionChanged.ts: HandleSelectionChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleSelectionChanged
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import ApplyLegacySelection from "../../../Legacy/Function/ApplyLegacySelection.js";

import AttachLegacyEditor from "../../../Legacy/Function/AttachLegacyEditor.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyUriOf from "../../../Legacy/Function/LegacyUriOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `window.didChangeTextEditorSelection`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Record = EditorEventRecordOf(Payload);

	const Uri = LegacyUriOf(Record, Method);

	const Flow = EditorFlowStateOf(State);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Editor = await AttachLegacyEditor(State, Flow, Uri, Position);

	if (!Editor) return;

	await ApplyLegacySelection(State, Flow, Editor, Record, Method);

	const ViewColumn = LegacyViewColumnOf(Record);

	if (ViewColumn !== undefined) {
		Editor.ViewColumn = ViewColumn;

		const Editors = ProxyOf(State, "ExtHostEditors");

		await Editors.$acceptEditorPositionData({
			[Editor.Id]: ViewColumn,
		});
	}
});
