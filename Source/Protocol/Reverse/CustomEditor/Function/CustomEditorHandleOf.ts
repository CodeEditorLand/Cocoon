/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorHandleOf.ts: CustomEditorHandleOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

/** Normalizes a custom-editor webview handle, rejecting a missing value. */

export default (Value: any, Method: string): string | number => {

	if (
		Value === undefined ||
		Value === null ||
		(typeof Value === "string" && Value.length === 0)
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return typeof Value === "number" || typeof Value === "string"
		? Value
		: String(Value);
};
