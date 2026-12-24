/**
 * # Cocoon/Source/Protocol/EditorFlow/Legacy/Function/LegacyUriOf.ts: LegacyUriOf.
 *
 * @module Protocol/EditorFlow/Legacy/Function/LegacyUriOf
 */

import NormalizeRequiredUri from "../../Normalize/Editor/Function/NormalizeRequiredUri.js";

/** Extracts a legacy URI from an event record (`uri`, `resource`, `uriComponents`). */

export default (Record: any, Method: string): any => {
	return NormalizeRequiredUri(
		Record?.uri ?? Record?.resource ?? Record?.uriComponents,

		Method,
	);
};
