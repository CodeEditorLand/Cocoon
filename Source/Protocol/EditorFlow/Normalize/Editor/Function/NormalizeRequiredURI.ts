/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/NormalizeRequiredURI.ts: NormalizeRequiredURI.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/NormalizeRequiredURI
 */

import { NormalizeURI } from "../../../../InitData.js";

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Normalizes a URI value and rejects a non-URI value. */

export default (Value: any, Method: string): any => {

	const Uri = NormalizeURI(Value);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingUri:${Method}`,
		);
	}

	return Uri;
};
