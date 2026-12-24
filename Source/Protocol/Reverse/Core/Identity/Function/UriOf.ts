/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/UriOf.ts: UriOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/UriOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import { NormalizeUri } from "../../../../InitData.js";

/** Extracts and normalizes a URI payload (`uri`, `uriComponents` or `resource`). */

export default (Payload: any, Method: string): any => {
	const Raw = Payload?.uri ?? Payload?.uriComponents ?? Payload?.resource;

	const Uri = NormalizeUri(Raw);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
};
