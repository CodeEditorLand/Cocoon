/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorViewTypeOf.ts: CustomEditorViewTypeOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorViewTypeOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

/** Normalizes a custom-editor view type, rejecting an empty value. */

export default (Value: any, Method: string): string => {

	const ViewType =
		typeof Value === "string"
			? Value
			: Value &&
				  typeof Value === "object" &&
				  typeof Value.viewType === "string"
				? Value.viewType
				: "";

	if (!ViewType) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingViewType:${Method}`,
		);
	}

	return ViewType;
};
