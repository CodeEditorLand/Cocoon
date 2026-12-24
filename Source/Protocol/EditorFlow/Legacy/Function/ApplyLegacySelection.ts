/**
 * # Cocoon/Source/Protocol/EditorFlow/Legacy/Function/ApplyLegacySelection.ts: ApplyLegacySelection.
 *
 * @module Protocol/EditorFlow/Legacy/Function/ApplyLegacySelection
 */

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import TransitionEditor from "../../Editor/Function/TransitionEditor.js";

import SelectionDtosOf from "../../Normalize/Selection/Function/SelectionDtosOf.js";

import ProxyOf from "../../State/Function/ProxyOf.js";

/** Applies legacy selection properties and optional position update. */

export default (async (
	State: ReverseState,

	_Flow: EditorFlowState,

	Editor: EditorFlowEditor,

	Record: any,

	Method: string,): Promise<void> => {
	const Selections = SelectionDtosOf(Record?.selections ?? Record?.selection);

	Editor.Selections = Selections;

	const SourceRaw = Record?.source ?? Record?.kind;

	const SelectionsDto: any = { selections: Selections };

	if (typeof SourceRaw === "string" && SourceRaw.length > 0) {
		SelectionsDto.source = SourceRaw;
	}

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPropertiesChanged(Editor.Id, {
		selections: SelectionsDto,
	});
});
