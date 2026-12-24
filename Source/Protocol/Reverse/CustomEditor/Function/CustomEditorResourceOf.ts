/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorResourceOf.ts: CustomEditorResourceOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorResourceOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import { NormalizeUri } from "../../../InitData.js";

/** Normalizes a custom-editor resource argument, rejecting a missing URI. */

export default (Value: any, Method: string): any => {
	const Resource = NormalizeUri(Value);

	if (
		!Resource ||
		typeof Resource !== "object" ||
		typeof Resource.scheme !== "string"
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingResource:${Method}`,
		);
	}

	return Resource;
};
