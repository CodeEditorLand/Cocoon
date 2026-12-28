/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Selection/Function/RangeDTOsOf.ts: RangeDTOsOf.
 *
 * @module Protocol/EditorFlow/Normalize/Selection/Function/RangeDTOsOf
 */

/** Converts Mountain's visible-range list into vanilla 1-based `Range` DTOs. */

export default (Value: any): any[] => {

	return (Array.isArray(Value) ? Value : Value ? [Value] : [])
		.map((Each: any) => {
			if (!Each || typeof Each !== "object") return undefined;

			if (
				typeof Each.startLineNumber === "number" &&
				typeof Each.startColumn === "number" &&
				typeof Each.endLineNumber === "number" &&
				typeof Each.endColumn === "number"
			) {
				return {
					endColumn: Each.endColumn,

					endLineNumber: Each.endLineNumber,

					startColumn: Each.startColumn,

					startLineNumber: Each.startLineNumber,
				};
			}

			if (
				Each.start &&
				Each.end &&
				typeof Each.start.line === "number" &&
				typeof Each.start.character === "number" &&
				typeof Each.end.line === "number" &&
				typeof Each.end.character === "number"
			) {
				return {
					endColumn: Each.end.character + 1,

					endLineNumber: Each.end.line + 1,

					startColumn: Each.start.character + 1,

					startLineNumber: Each.start.line + 1,
				};
			}

			if (
				Each.start &&
				Each.end &&
				typeof Each.start.lineNumber === "number" &&
				typeof Each.start.column === "number" &&
				typeof Each.end.lineNumber === "number" &&
				typeof Each.end.column === "number"
			) {
				return {
					endColumn: Each.end.column,

					endLineNumber: Each.end.lineNumber,

					startColumn: Each.start.column,

					startLineNumber: Each.start.lineNumber,
				};
			}

			return undefined;
		})
		.filter(Boolean);
};
