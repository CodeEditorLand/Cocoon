/**
 * # Cocoon/Source/Protocol/EditorFlow/Legacy/Function/LegacyViewColumnOf.ts: LegacyViewColumnOf.
 *
 * @module Protocol/EditorFlow/Legacy/Function/LegacyViewColumnOf
 */

/** Extracts the 0-based editor position from a legacy 1-based `viewColumn`. */

export default (Record: any): number | undefined => {

	const Raw =
		Record?.viewColumn ?? Record?.position ?? Record?.editorPosition;

	if (typeof Raw === "number" && Number.isFinite(Raw)) {
		return Raw >= 1 ? Math.floor(Raw) - 1 : 0;
	}

	return undefined;
};
