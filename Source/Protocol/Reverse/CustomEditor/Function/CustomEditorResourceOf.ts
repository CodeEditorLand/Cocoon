/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorResourceOf.ts: CustomEditorResourceOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorResourceOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import { NormalizeURI } from "../../../InitData.js";

/** Normalizes a custom-editor resource argument, rejecting a missing URI. */

export default (Value: any, Method: string): any => {

	const Resource = NormalizeURI(Value);

	if (
		!Resource ||
		typeof Resource !== "object" ||
		typeof Resource.scheme !== "string"
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingResource:${Method}`,
		);
	}

	return Resource;
};
