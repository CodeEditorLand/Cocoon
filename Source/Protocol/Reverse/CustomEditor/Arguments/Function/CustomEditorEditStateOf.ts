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
): { Resource: any; ViewType: string; EditID: number; IsDirty: boolean } => {

	const { Resource, ViewType } = CustomEditorDocumentOf(Payload, Method);

	const EditIDRaw = CustomEditorArgumentOf(Payload, 2, "editId");

	const EditID =
		typeof EditIDRaw === "number" && Number.isFinite(EditIDRaw)

			? EditIDRaw
			: Number(EditIDRaw) || 0;

	const DirtyRaw = CustomEditorArgumentOf(Payload, 3, "isDirty");

	const IsDirty = DirtyRaw === true || DirtyRaw === "true" || DirtyRaw === 1;

	return { EditID, IsDirty, Resource, ViewType };
};
