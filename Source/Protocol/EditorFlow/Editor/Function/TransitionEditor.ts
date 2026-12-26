/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/TransitionEditor.ts: TransitionEditor.
 *
 * @module Protocol/EditorFlow/Editor/Function/TransitionEditor
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorLifecyclePhase from "../../Contract/Type/EditorLifecyclePhase.js";

import EditorTransitions from "../../State/Value/EditorTransitions.js";

/** Applies one state-machine transition to an editor. */

export default (
	Editor: EditorFlowEditor,

	To: EditorLifecyclePhase,

	Method: string,
): void => {

	const From = Editor.Phase;

	if (From === To) return;

	if (!EditorTransitions[From]?.includes(To)) {
		throw new gRPCError(
			gRPCStatus.Internal,

			`Cocoon:Reverse:InvalidEditorTransition:${Method}:${From}->${To}`,
		);
	}

	Editor.Phase = To;

	Editor.History.push(To);

	if (Editor.History.length > 64) {
		Editor.History.splice(0, Editor.History.length - 64);
	}
};
