/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Selection/Function/DiffLineChangeOf.ts: DiffLineChangeOf.
 *
 * @module Protocol/EditorFlow/Normalize/Selection/Function/DiffLineChangeOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Converts one Monaco `ILineChange` or vanilla tuple into an exclusive range tuple. */

export default (Change: any, Method?: string): number[] => {

	if (Array.isArray(Change)) {
		const [OriginalStart, OriginalEnd, ModifiedStart, ModifiedEnd] = Change;

		if (
			typeof OriginalStart === "number" &&
			typeof OriginalEnd === "number" &&
			typeof ModifiedStart === "number" &&
			typeof ModifiedEnd === "number" &&
			Number.isFinite(OriginalStart) &&
			Number.isFinite(OriginalEnd) &&
			Number.isFinite(ModifiedStart) &&
			Number.isFinite(ModifiedEnd)
		) {
			return [OriginalStart, OriginalEnd, ModifiedStart, ModifiedEnd];
		}

		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidDiffChange:${Method ?? "Unknown"}`,
		);
	}

	const OriginalStart =
		typeof Change?.originalStartLineNumber === "number"
			? Change.originalStartLineNumber
			: 0;

	const ModifiedStart =
		typeof Change?.modifiedStartLineNumber === "number"
			? Change.modifiedStartLineNumber
			: 0;

	const OriginalEnd =
		typeof Change?.originalEndLineNumberExclusive === "number"
			? Change.originalEndLineNumberExclusive
			: typeof Change?.originalEndLineNumber === "number" &&
				  Change.originalEndLineNumber > 0 &&
				  Change.originalEndLineNumber >= OriginalStart
				? Change.originalEndLineNumber + 1
				: OriginalStart;

	const ModifiedEnd =
		typeof Change?.modifiedEndLineNumberExclusive === "number"
			? Change.modifiedEndLineNumberExclusive
			: typeof Change?.modifiedEndLineNumber === "number" &&
				  Change.modifiedEndLineNumber > 0 &&
				  Change.modifiedEndLineNumber >= ModifiedStart
				? Change.modifiedEndLineNumber + 1
				: ModifiedStart;

	return [OriginalStart, OriginalEnd, ModifiedStart, ModifiedEnd];
};
