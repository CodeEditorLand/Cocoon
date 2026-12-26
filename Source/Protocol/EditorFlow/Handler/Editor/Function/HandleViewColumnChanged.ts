/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleViewColumnChanged.ts: HandleViewColumnChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleViewColumnChanged
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import AttachLegacyEditor from "../../../Legacy/Function/AttachLegacyEditor.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyURIOf from "../../../Legacy/Function/LegacyURIOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptTextEditorViewColumnChanged`. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> => {

	const Record = EditorEventRecordOf(Payload);

	const Uri = LegacyURIOf(Record, Method);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Flow = EditorFlowStateOf(State);

	const Editor = await AttachLegacyEditor(State, Flow, Uri, Position);

	if (!Editor) return;

	Editor.ViewColumn = Position;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	await ProxyOf(State, "ExtHostEditors").$acceptEditorPositionData({
		[Editor.ID]: Position,
	});
};
