/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/ActivateEditor.ts: ActivateEditor.
 *
 * @module Protocol/EditorFlow/Editor/Function/ActivateEditor
 */

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import RequireEditor from "./RequireEditor.js";

import TransitionEditor from "./TransitionEditor.js";

/** Makes `ID` the active editor (or clears it) and updates editor phases. */

export default (
	Flow: EditorFlowState,

	ID: string | null,

	Method: string,
): void => {

	const Previous = Flow.ActiveEditor;

	if (Previous && Previous !== ID) {
		const PrevEditor = Flow.Editors.get(Previous);

		if (PrevEditor && PrevEditor.Phase === "Active") {
			PrevEditor.Phase = "PropertiesChanged";

			PrevEditor.History.push("PropertiesChanged");
		}
	}

	Flow.ActiveEditor = ID;

	if (ID !== null) {
		TransitionEditor(RequireEditor(Flow, ID, Method), "Active", Method);
	}
};
