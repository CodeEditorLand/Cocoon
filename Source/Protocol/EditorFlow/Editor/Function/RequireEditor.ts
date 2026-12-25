/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/RequireEditor.ts: RequireEditor.
 *
 * @module Protocol/EditorFlow/Editor/Function/RequireEditor
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import EditorIdOf from "../../Normalize/Editor/Function/EditorIdOf.js";

/** Looks up an editor by explicit id, raising `UnknownEditor` when absent. */

export default (
	Flow: EditorFlowState,

	Id: any,

	Method: string,
): EditorFlowEditor => {
	const Key = EditorIdOf(Id, Method);

	const Editor = Flow.Editors.get(Key);

	if (!Editor) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownEditor:${Method}:${Key}`,
		);
	}

	return Editor;
};
