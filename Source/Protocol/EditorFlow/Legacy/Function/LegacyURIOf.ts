/**
 * # Cocoon/Source/Protocol/EditorFlow/Legacy/Function/LegacyURIOf.ts: LegacyURIOf.
 *
 * @module Protocol/EditorFlow/Legacy/Function/LegacyURIOf
 */

import NormalizeRequiredURI from "../../Normalize/Editor/Function/NormalizeRequiredURI.js";

/** Extracts a legacy URI from an event record (`uri`, `resource`, `uriComponents`). */

export default (Record: any, Method: string): any => {

	return NormalizeRequiredURI(
		Record?.uri ?? Record?.resource ?? Record?.uriComponents,

		Method,
	);
};
