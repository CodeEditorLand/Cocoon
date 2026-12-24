/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthUriOf.ts: CommentsLfAuthUriOf.
 *
 * @module Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthUriOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import { NormalizeUri } from "../../../../InitData.js";

/** Requires a URI-shaped value and normalizes it to URI components. */

export default (Value: any, Method: string): any => {
	const Uri = NormalizeUri(Value);

	if (Uri === undefined || Uri === null) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
};
