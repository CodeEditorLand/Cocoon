/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/AttachEditor.ts: AttachEditor.
 *
 * @module Protocol/EditorFlow/Editor/Function/AttachEditor
 */

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import KeyOf from "../../Normalize/Editor/Function/KeyOf.js";

import EditorOptionsDtoOf from "../../Normalize/Selection/Function/EditorOptionsDtoOf.js";

import RangeDtosOf from "../../Normalize/Selection/Function/RangeDtosOf.js";

import SelectionDtosOf from "../../Normalize/Selection/Function/SelectionDtosOf.js";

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

	const ExistingId = Flow.EditorByKey.get(Key);

	if (ExistingId !== undefined) {
		const Existing = Flow.Editors.get(ExistingId);

		if (Existing) return { Added: false, Editor: Existing };

		Flow.EditorByKey.delete(Key);
	}

	const Id = `land-editor-${Flow.NextEditorId++}`;

	const Editor: EditorFlowEditor = {
		DiffInfo: undefined,

		History: ["DocumentOpened", "EditorAttached"],

		Id,

		Key,

		Options: EditorOptionsDtoOf({}),

		Phase: "EditorAttached",

		Selections: SelectionDtosOf([]),

		Uri,

		ViewColumn: Position,

		VisibleRanges: RangeDtosOf([]),
	};

	Flow.Editors.set(Id, Editor);

	Flow.EditorByKey.set(Key, Id);

	Flow.Visible.add(Id);

	return { Added: true, Editor };
};
