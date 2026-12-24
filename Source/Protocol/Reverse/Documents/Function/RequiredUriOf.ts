/**
 * # Cocoon/Source/Protocol/Reverse/Documents/Function/RequiredUriOf.ts: RequiredUriOf.
 *
 * @module Protocol/Reverse/Documents/Function/RequiredUriOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import { NormalizeUri } from "../../../InitData.js";

/** Normalizes a URI value and rejects a non-URI value. */

export default (Value: any, Method: string): any => {
	const Uri = NormalizeUri(Value);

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
