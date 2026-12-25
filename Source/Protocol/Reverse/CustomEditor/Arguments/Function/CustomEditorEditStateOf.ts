/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Arguments/Function/CustomEditorEditStateOf.ts: CustomEditorEditStateOf.
 *
 * @module Protocol/Reverse/CustomEditor/Arguments/Function/CustomEditorEditStateOf
 */

import CustomEditorArgumentOf from "../../Function/CustomEditorArgumentOf.js";

import CustomEditorDocumentOf from "../../Function/CustomEditorDocumentOf.js";

/** Extracts `(resource, viewType, editId, isDirty)` for `$undo`/`$redo`. */

export default (
	Payload: any,

	Method: string,
): { Resource: any; ViewType: string; EditId: number; IsDirty: boolean } => {
	const { Resource, ViewType } = CustomEditorDocumentOf(Payload, Method);

	const EditIdRaw = CustomEditorArgumentOf(Payload, 2, "editId");

	const EditId =
		typeof EditIdRaw === "number" && Number.isFinite(EditIdRaw)
			? EditIdRaw
			: Number(EditIdRaw) || 0;

	const DirtyRaw = CustomEditorArgumentOf(Payload, 3, "isDirty");

	const IsDirty = DirtyRaw === true || DirtyRaw === "true" || DirtyRaw === 1;

	return { EditId, IsDirty, Resource, ViewType };
};
