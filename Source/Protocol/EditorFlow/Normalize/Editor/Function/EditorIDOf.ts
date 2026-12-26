/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/EditorIDOf.ts: EditorIDOf.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/EditorIDOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts a required editor id from a string or number value. */

export default (Value: any, Method: string): string => {

	if (typeof Value === "string" && Value.length > 0) return Value;

	if (typeof Value === "number" && Number.isFinite(Value)) {
		return String(Value);
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingEditorId:${Method}`,
	);
};
