/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/URILabelOf.ts: URILabelOf.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/URILabelOf
 */

/** Human-readable URI label used in explicit error messages. */

export default (Uri: any): string => {

	return `${Uri?.scheme ?? ""}://${Uri?.authority ?? ""}${Uri?.path ?? ""}`;
};
