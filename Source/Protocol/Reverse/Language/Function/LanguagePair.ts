/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/LanguagePair.ts: LanguagePair.
 *
 * @module Protocol/Reverse/Language/Function/LanguagePair
 */

import HandleOf from "../../Core/Identity/Function/HandleOf.js";

import URIOf from "../../Core/Identity/Function/URIOf.js";

/** Reads `[handle, resource]` from Mountain's language-feature arguments. */

export default (Args: any[], Method: string): [any, any] => {

	return [
		HandleOf({ handle: Args[0] }, Method),

		URIOf({ uri: Args[1] }, Method),
	];
};
