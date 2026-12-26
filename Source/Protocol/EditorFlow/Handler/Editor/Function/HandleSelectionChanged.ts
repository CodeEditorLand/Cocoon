/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleSelectionChanged.ts: HandleSelectionChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleSelectionChanged
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import ApplyLegacySelection from "../../../Legacy/Function/ApplyLegacySelection.js";

import AttachLegacyEditor from "../../../Legacy/Function/AttachLegacyEditor.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyURIOf from "../../../Legacy/Function/LegacyURIOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `window.didChangeTextEditorSelection`. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> => {

	const Record = EditorEventRecordOf(Payload);

	const Uri = LegacyURIOf(Record, Method);

	const Flow = EditorFlowStateOf(State);

	const Editor = await AttachLegacyEditor(
		State,

		Flow,

		Uri,

		LegacyViewColumnOf(Record) ?? 0,
	);

	if (!Editor) return;

	await ApplyLegacySelection(State, Flow, Editor, Record, Method);

	const ViewColumn = LegacyViewColumnOf(Record);

	if (ViewColumn !== undefined) {
		Editor.ViewColumn = ViewColumn;

		await ProxyOf(State, "ExtHostEditors").$acceptEditorPositionData({
			[Editor.ID]: ViewColumn,
		});
	}
};
