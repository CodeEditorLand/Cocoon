/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleEditorPositionData.ts: HandleEditorPositionData.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleEditorPositionData
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import RequireEditor from "../../../Editor/Function/RequireEditor.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import NormalizeEditorPosition from "../../../Normalize/Editor/Function/NormalizeEditorPosition.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

import ParsePositionEntries from "../../Parse/Function/ParsePositionEntries.js";

/** Handles vanilla `ExtHostEditors$acceptEditorPositionData`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Entries = ParsePositionEntries(Payload, Method);

	const Flow = EditorFlowStateOf(State);

	const Out: Record<string, number> = {};

	for (const [Id, PositionRaw] of Entries) {
		const Editor = RequireEditor(Flow, Id, Method);

		const Position = NormalizeEditorPosition(PositionRaw, Method, Id);

		Editor.ViewColumn = Position;

		TransitionEditor(Editor, "PropertiesChanged", Method);

		Out[Id] = Position;
	}

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPositionData(Out);
});
