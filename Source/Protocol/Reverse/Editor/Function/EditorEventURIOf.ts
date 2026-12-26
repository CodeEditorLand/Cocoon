/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EditorEventURIOf.ts: EditorEventURIOf.
 *
 * @module Protocol/Reverse/Editor/Function/EditorEventURIOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import { NormalizeURI } from "../../../InitData.js";

/** Extracts and normalizes the URI of an editor event. */

export default (Record: any, Method: string): any => {

	const Uri = NormalizeURI(
		Record?.uri ?? Record?.resource ?? Record?.uriComponents,
	);

	if (
		!Uri ||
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
