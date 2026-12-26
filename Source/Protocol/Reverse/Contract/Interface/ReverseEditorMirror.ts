/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseEditorMirror.ts: ReverseEditorMirror.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseEditorMirror
 */

// =========================================================================
// Legacy mapping helpers (reverse-legacy-mapping).
// =========================================================================

/** Per-dispatcher synthetic ext-host editor mirror. */

export default interface ReverseEditorMirror {

	/** Document key -> synthetic ext-host editor id. */
	readonly Editors: Map<string, string>;

	/** Synthetic ext-host editor id -> document key. */
	readonly EditorUris: Map<string, string>;

	/** Editor ids currently announced as visible. */
	readonly Visible: Set<string>;

	/** Next synthetic editor id counter. */
	NextEditorID: number;
}
