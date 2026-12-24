/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorHandleOf.ts: CustomEditorHandleOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorHandleOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

/** Normalizes a custom-editor webview handle, rejecting a missing value. */

export default (Value: any, Method: string): string | number => {
	if (
		Value === undefined ||
		Value === null ||
		(typeof Value === "string" && Value.length === 0)
	) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return typeof Value === "number" || typeof Value === "string"
		? Value
		: String(Value);
};
