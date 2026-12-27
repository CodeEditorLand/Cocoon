/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/URIOf.ts: URIOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/URIOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import { NormalizeURI } from "../../../../InitData.js";

/** Extracts and normalizes a URI payload (`uri`, `uriComponents` or `resource`). */

export default (Payload: any, Method: string): any => {
	const URI = NormalizeURI(
		Payload?.uri ?? Payload?.uriComponents ?? Payload?.resource,
	);

	if (
		!URI ||
		typeof URI !== "object" ||
		typeof URI.scheme !== "string" ||
		typeof URI.path !== "string"
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingURI:${Method}`,
		);
	}

	return URI;
};
