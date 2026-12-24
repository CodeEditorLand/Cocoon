/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/UriLabelOf.ts: UriLabelOf.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/UriLabelOf
 */

/** Human-readable URI label used in explicit error messages. */

export default (Uri: any): string => {
	return `${Uri?.scheme ?? ""}://${Uri?.authority ?? ""}${Uri?.path ?? ""}`;
};
