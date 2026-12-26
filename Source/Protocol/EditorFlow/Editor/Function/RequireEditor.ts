/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/RequireEditor.ts: RequireEditor.
 *
 * @module Protocol/EditorFlow/Editor/Function/RequireEditor
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import EditorIDOf from "../../Normalize/Editor/Function/EditorIDOf.js";

/** Looks up an editor by explicit id, raising `UnknownEditor` when absent. */

export default (
	Flow: EditorFlowState,

	ID: any,

	Method: string,
): EditorFlowEditor => {

	const Key = EditorIDOf(ID, Method);

	const Editor = Flow.Editors.get(Key);

	if (!Editor) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownEditor:${Method}:${Key}`,
		);
	}

	return Editor;
};
