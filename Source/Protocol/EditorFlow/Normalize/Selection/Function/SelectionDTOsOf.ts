/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Selection/Function/SelectionDTOsOf.ts: SelectionDTOsOf.
 *
 * @module Protocol/EditorFlow/Normalize/Selection/Function/SelectionDTOsOf
 */

/** Converts Mountain's selection list into vanilla 1-based `Selection` DTOs. */

export default (Value: any): any[] => {

	const Out = (Array.isArray(Value) ? Value : Value ? [Value] : [])
		.map((Each: any) => {
			if (!Each || typeof Each !== "object") return undefined;

			if (
				typeof Each.selectionStartLineNumber === "number" &&
				typeof Each.selectionStartColumn === "number" &&
				typeof Each.positionLineNumber === "number" &&
				typeof Each.positionColumn === "number"
			) {
				return {
					positionColumn: Each.positionColumn,

					positionLineNumber: Each.positionLineNumber,

					selectionStartColumn: Each.selectionStartColumn,

					selectionStartLineNumber: Each.selectionStartLineNumber,
				};
			}

			if (
				typeof Each.startLineNumber === "number" &&
				typeof Each.startColumn === "number" &&
				typeof Each.endLineNumber === "number" &&
				typeof Each.endColumn === "number"
			) {
				return {
					positionColumn: Each.endColumn,

					positionLineNumber: Each.endLineNumber,

					selectionStartColumn: Each.startColumn,

					selectionStartLineNumber: Each.startLineNumber,
				};
			}

			if (
				Each.anchor &&
				Each.active &&
				typeof Each.anchor.line === "number" &&
				typeof Each.anchor.character === "number" &&
				typeof Each.active.line === "number" &&
				typeof Each.active.character === "number"
			) {
				return {
					positionColumn: Each.active.character + 1,

					positionLineNumber: Each.active.line + 1,

					selectionStartColumn: Each.anchor.character + 1,

					selectionStartLineNumber: Each.anchor.line + 1,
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
					positionColumn: Each.end.character + 1,

					positionLineNumber: Each.end.line + 1,

					selectionStartColumn: Each.start.character + 1,

					selectionStartLineNumber: Each.start.line + 1,
				};
			}

			return undefined;
		})
		.filter(Boolean);

	if (Out.length === 0) {
		return [
			{
				positionColumn: 1,

				positionLineNumber: 1,

				selectionStartColumn: 1,

				selectionStartLineNumber: 1,
			},
		];
	}

	return Out;
};
