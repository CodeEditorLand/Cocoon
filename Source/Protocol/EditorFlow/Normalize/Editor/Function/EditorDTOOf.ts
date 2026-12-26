/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/EditorDTOOf.ts: EditorDTOOf.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/EditorDTOOf
 */

import type EditorFlowEditor from "../../../Contract/Interface/EditorFlowEditor.js";

/** Builds the vanilla `addedEditors` DTO for one mirrored editor. */

export default (Editor: EditorFlowEditor): any => {

	return {
		documentUri: Editor.Uri,

		editorPosition: Editor.ViewColumn,

		id: Editor.ID,

		options: Editor.Options,

		selections: Editor.Selections,

		visibleRanges: Editor.VisibleRanges,
	};
};
