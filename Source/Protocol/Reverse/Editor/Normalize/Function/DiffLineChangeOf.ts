/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Normalize/Function/DiffLineChangeOf.ts: DiffLineChangeOf.
 *
 * @module Protocol/Reverse/Editor/Normalize/Function/DiffLineChangeOf
 */

/** Converts one Monaco `ILineChange` into a vanilla exclusive range tuple. */

export default (Change: any): number[] => {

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
