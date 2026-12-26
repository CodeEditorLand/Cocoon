/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/LanguagePositionOf.ts: LanguagePositionOf.
 *
 * @module Protocol/Reverse/Language/Function/LanguagePositionOf
 */

/** Rewrites Mountain's position spellings to vanilla `IPosition` keys. */

export default (Value: any): any => {

	if (!Value || typeof Value !== "object") return Value;

	if (
		typeof Value.lineNumber === "number" ||
		typeof Value.column === "number"
	) {
		return Value;
	}

	if (typeof Value.line === "number" || typeof Value.character === "number") {
		return {
			column: typeof Value.character === "number" ? Value.character : 0,

			lineNumber: typeof Value.line === "number" ? Value.line : 0,
		};
	}

	if (typeof Value.Line === "number" || typeof Value.Character === "number") {
		return {
			column: typeof Value.Character === "number" ? Value.Character : 0,

			lineNumber: typeof Value.Line === "number" ? Value.Line : 0,
		};
	}

	return Value;
};
