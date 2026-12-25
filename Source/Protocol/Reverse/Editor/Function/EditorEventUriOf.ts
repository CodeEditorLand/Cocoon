/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EditorEventUriOf.ts: EditorEventUriOf.
 *
 * @module Protocol/Reverse/Editor/Function/EditorEventUriOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import { NormalizeUri } from "../../../InitData.js";

/** Extracts and normalizes the URI of an editor event. */

export default (Record: any, Method: string): any => {
	const Uri = NormalizeUri(
		Record?.uri ?? Record?.resource ?? Record?.uriComponents,
	);

	if (
		!Uri ||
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
