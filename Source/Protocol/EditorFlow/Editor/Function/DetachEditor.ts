/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/DetachEditor.ts: DetachEditor.
 *
 * @module Protocol/EditorFlow/Editor/Function/DetachEditor
 */

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import TransitionEditor from "./TransitionEditor.js";

/** Detaches one editor from the state and reports whether it was active. */

export default (
	Flow: EditorFlowState,

	ID: string,

	Method: string,
): { ClearedActive: boolean; Detached: boolean } => {

	const Editor = Flow.Editors.get(ID);

	if (!Editor) return { ClearedActive: false, Detached: false };

	TransitionEditor(Editor, "EditorDetached", Method);

	Flow.Editors.delete(ID);

	Flow.Visible.delete(ID);

	if (Flow.EditorByKey.get(Editor.Key) === ID) {
		Flow.EditorByKey.delete(Editor.Key);
	}

	const ClearedActive = Flow.ActiveEditor === ID;

	if (ClearedActive) Flow.ActiveEditor = null;

	return { ClearedActive, Detached: true };
};
