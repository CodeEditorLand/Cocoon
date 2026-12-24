/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleEditorDiffInformation.ts: HandleEditorDiffInformation.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleEditorDiffInformation
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import RequireEditor from "../../../Editor/Function/RequireEditor.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import NormalizeDiffInformation from "../../../Normalize/Selection/Function/NormalizeDiffInformation.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

import ParseDiffPayload from "../../Parse/Function/ParseDiffPayload.js";

/** Handles vanilla `ExtHostEditors$acceptEditorDiffInformation`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const { Id, Diff } = ParseDiffPayload(Payload, Method);

	const Flow = EditorFlowStateOf(State);

	const Editor = RequireEditor(Flow, Id, Method);

	const DiffInfo = NormalizeDiffInformation(Diff, Method);

	Editor.DiffInfo = DiffInfo;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorDiffInformation(Id, DiffInfo);
});
