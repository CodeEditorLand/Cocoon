/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleOptionsChanged.ts: HandleOptionsChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleOptionsChanged
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import AttachLegacyEditor from "../../../Legacy/Function/AttachLegacyEditor.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyURIOf from "../../../Legacy/Function/LegacyURIOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorOptionsDTOOf from "../../../Normalize/Selection/Function/EditorOptionsDTOOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptTextEditorOptionsChanged`. */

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

	const Options = EditorOptionsDTOOf(
		Record?.options ?? Record,

		Editor.Options,
	);

	Editor.Options = Options;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	await ProxyOf(State, "ExtHostEditors").$acceptEditorPropertiesChanged(
		Editor.ID,

		{
			options: Options,
		},
	);
};
