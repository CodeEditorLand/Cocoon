/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EditorPositionOf.ts: EditorPositionOf.
 *
 * @module Protocol/Reverse/Editor/Function/EditorPositionOf
 */

/** Converts Mountain's 1-based `viewColumn` into a 0-based editor position. */

export default (Record: any): number => {

	const Raw =
		Record?.viewColumn ?? Record?.position ?? Record?.editorPosition;

	if (typeof Raw === "number" && Number.isFinite(Raw)) {
		return Raw >= 1 ? Math.floor(Raw) - 1 : 0;
	}

	return 0;
};
