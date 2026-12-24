/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/EditorIdOf.ts: EditorIdOf.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/EditorIdOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

/** Extracts a required editor id from a string or number value. */

export default (Value: any, Method: string): string => {
	if (typeof Value === "string" && Value.length > 0) return Value;

	if (typeof Value === "number" && Number.isFinite(Value)) {
		return String(Value);
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingEditorId:${Method}`,
	);
};
