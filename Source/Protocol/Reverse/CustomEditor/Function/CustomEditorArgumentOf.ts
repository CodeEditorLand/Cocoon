/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorArgumentOf.ts: CustomEditorArgumentOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorArgumentOf
 */

// =========================================================================
// Custom editor resolve/save/undo/redo flow.
//
// The workbench sends the vanilla `ExtHostCustomEditorsShape` calls through
// Mountain's reverse bridge as `ExtHostCustomEditors$<method>`; each route
// below maps it to `ExtHostCustomEditors.$<method>`. Signatures and DTOs
// mirror the compiled read-only reference
// `Element/Rest/Target/Microsoft/VSCode/out/vs/workbench/api/common/extHostCustomEditors.js`:
// `$createCustomDocument(resource, viewType, backupId, untitledDocumentData,
// token)`, `$resolveCustomEditor(resource, handle, viewType, initData,
// position, token)`, `$onSave`, `$onSaveAs`, `$undo`, `$redo`, `$revert`,
// `$resolveCustomEditorOutline`, `$resolveCustomEditorInlineDiff`,
// `$resolveCustomEditorSideBySideDiff`, `$disposeCustomDocument`,
// `$disposeEdits` and `$onMoveCustomEditor`.
//
// Mountain's legacy `ExtHostCustomEditors$onSaveCustomDocument` request route
// above stays as an alias for `$onSave`. The appended
// `ExtHostCustomEditors$resolveCustomEditor` route replaces the earlier legacy
// normalizer with one that accepts both the legacy
// `[resource, viewType, handle]` order and the vanilla
// `(resource, handle, viewType, initData, position, token)` order.
// =========================================================================

/** Reads a custom-editor positional or named argument. */

export default (Payload: any, Index: number, Key: string): any => {

	const Source =
		!Array.isArray(Payload) && Array.isArray(Payload?.args)

			? Payload.args
			: Payload;

	if (Array.isArray(Source)) return Source[Index];

	if (Source && typeof Source === "object") return Source[Key];

	return undefined;
};
