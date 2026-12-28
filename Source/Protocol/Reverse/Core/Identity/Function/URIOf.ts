/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/URIOf.ts: URIOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/URIOf
 */

import RequiredURIOf from "../../../Documents/Function/RequiredURIOf.js";

/** Extracts and normalizes a URI payload (`uri`, `uriComponents` or `resource`). */

export default (Payload: any, Method: string): any =>
	RequiredURIOf(
		Payload?.uri ?? Payload?.uriComponents ?? Payload?.resource,

		Method,
	);
