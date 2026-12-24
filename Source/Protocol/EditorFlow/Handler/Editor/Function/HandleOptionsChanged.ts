/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleOptionsChanged.ts: HandleOptionsChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleOptionsChanged
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import AttachLegacyEditor from "../../../Legacy/Function/AttachLegacyEditor.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyUriOf from "../../../Legacy/Function/LegacyUriOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorOptionsDtoOf from "../../../Normalize/Selection/Function/EditorOptionsDtoOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptTextEditorOptionsChanged`. */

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

	const Options = EditorOptionsDtoOf(
		Record?.options ?? Record,

		Editor.Options,
	);

	Editor.Options = Options;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPropertiesChanged(Editor.Id, {
		options: Options,
	});
});
