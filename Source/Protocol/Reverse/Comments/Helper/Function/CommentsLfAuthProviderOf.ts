/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthProviderOf.ts: CommentsLfAuthProviderOf.
 *
 * @module Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthProviderOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import CommentsLfAuthFirstOf from "./CommentsLfAuthFirstOf.js";

/** Reads a non-empty provider id from a positional or named argument. */

export default (
	Payload: any,

	Method: string,
): string => {

	const Raw = CommentsLfAuthFirstOf(Payload, 0, [
		"providerId",

		"provider",

		"id",
	]);

	if (typeof Raw !== "string" || Raw.length === 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingProviderId:${Method}`,
		);
	}

	return Raw;
};
