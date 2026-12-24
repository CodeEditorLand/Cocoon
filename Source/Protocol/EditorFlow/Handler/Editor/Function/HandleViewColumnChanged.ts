/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleViewColumnChanged.ts: HandleViewColumnChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleViewColumnChanged
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import AttachLegacyEditor from "../../../Legacy/Function/AttachLegacyEditor.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyUriOf from "../../../Legacy/Function/LegacyUriOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptTextEditorViewColumnChanged`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Record = EditorEventRecordOf(Payload);

	const Uri = LegacyUriOf(Record, Method);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Flow = EditorFlowStateOf(State);

	const Editor = await AttachLegacyEditor(State, Flow, Uri, Position);

	if (!Editor) return;

	Editor.ViewColumn = Position;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPositionData({ [Editor.Id]: Position });
});
