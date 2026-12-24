/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/NormalizeRequiredUri.ts: NormalizeRequiredUri.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/NormalizeRequiredUri
 */

import { NormalizeUri } from "../../../../InitData.js";

import { GrpcError, GrpcStatus } from "../../../../Server.js";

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
