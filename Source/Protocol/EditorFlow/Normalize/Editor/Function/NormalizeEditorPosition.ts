/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/NormalizeEditorPosition.ts: NormalizeEditorPosition.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/NormalizeEditorPosition
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Normalizes a vanilla 0-based `EditorGroupColumn` value. */

export default (
	Value: any,

	Method: string,

	ID: string,
): number => {

	if (Value === undefined || Value === null) return 0;

	if (typeof Value === "number" && Number.isFinite(Value) && Value >= 0) {
		return Math.floor(Value);
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:InvalidEditorPosition:${Method}:${ID}`,
	);
};
