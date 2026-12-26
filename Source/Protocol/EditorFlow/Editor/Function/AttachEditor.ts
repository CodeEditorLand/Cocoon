/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/AttachEditor.ts: AttachEditor.
 *
 * @module Protocol/EditorFlow/Editor/Function/AttachEditor
 */

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import KeyOf from "../../Normalize/Editor/Function/KeyOf.js";

import EditorOptionsDTOOf from "../../Normalize/Selection/Function/EditorOptionsDTOOf.js";

import RangeDTOsOf from "../../Normalize/Selection/Function/RangeDTOsOf.js";

import SelectionDTOsOf from "../../Normalize/Selection/Function/SelectionDTOsOf.js";

/**
 * Returns the editor for `Uri`, attaching one when the document is mirrored.
 * Does not call the ext-host proxy; the caller sends `addedEditors` first.
 */

export default (
	Flow: EditorFlowState,

	Uri: any,

	Position: number,
): { Added: boolean; Editor: EditorFlowEditor } => {

	const Key = KeyOf(Uri);

	const ExistingID = Flow.EditorByKey.get(Key);

	if (ExistingID !== undefined) {
		const Existing = Flow.Editors.get(ExistingID);

		if (Existing) return { Added: false, Editor: Existing };

		Flow.EditorByKey.delete(Key);
	}

	const ID = `land-editor-${Flow.NextEditorID++}`;

	const Editor: EditorFlowEditor = {
		DiffInfo: undefined,

		History: ["DocumentOpened", "EditorAttached"],

		ID,

		Key,

		Options: EditorOptionsDTOOf({}),

		Phase: "EditorAttached",

		Selections: SelectionDTOsOf([]),

		Uri,

		ViewColumn: Position,

		VisibleRanges: RangeDTOsOf([]),
	};

	Flow.Editors.set(ID, Editor);

	Flow.EditorByKey.set(Key, ID);

	Flow.Visible.add(ID);

	return { Added: true, Editor };
};
