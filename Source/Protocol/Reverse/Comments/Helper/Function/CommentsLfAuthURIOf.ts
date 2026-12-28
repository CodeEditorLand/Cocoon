/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthURIOf.ts: CommentsLfAuthURIOf.
 *
 * @module Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthURIOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import { NormalizeURI } from "../../../../InitData.js";

/** Requires a URI-shaped value and normalizes it to URI components. */

export default (Value: any, Method: string): any => {

	const URI = NormalizeURI(Value);

	if (URI === undefined || URI === null) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingURI:${Method}`,
		);
	}

	return URI;
};
