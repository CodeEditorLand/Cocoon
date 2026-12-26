/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Selection/Function/EditorOptionsDTOOf.ts: EditorOptionsDTOOf.
 *
 * @module Protocol/EditorFlow/Normalize/Selection/Function/EditorOptionsDTOOf
 */

import PositiveIntOr from "../../Editor/Function/PositiveIntOr.js";

/** Builds a complete vanilla `TextEditorOptions` DTO, preserving `Fallback` fields. */

export default (Value: any, Fallback?: any): any => {

	const Raw =
		Value && typeof Value === "object" && !Array.isArray(Value)

			? Value
			: {};

	const Base =
		Fallback && typeof Fallback === "object" && !Array.isArray(Fallback)

			? Fallback
			: {};

	const TabSize = PositiveIntOr(
		Raw.tabSize ?? Raw.TabSize,

		PositiveIntOr(Base.tabSize, 4),
	);

	const IndentSize = PositiveIntOr(
		Raw.indentSize ?? Raw.originalIndentSize ?? Raw.IndentSize,

		PositiveIntOr(Base.indentSize ?? Base.originalIndentSize, TabSize),
	);

	return {
		cursorStyle:
			typeof Raw.cursorStyle === "number"
				? Raw.cursorStyle
				: typeof Base.cursorStyle === "number"
					? Base.cursorStyle
					: 1,

		indentSize: IndentSize,

		insertSpaces:
			typeof Raw.insertSpaces === "boolean"
				? Raw.insertSpaces
				: typeof Base.insertSpaces === "boolean"
					? Base.insertSpaces
					: true,

		lineNumbers:
			typeof Raw.lineNumbers === "number"
				? Raw.lineNumbers
				: typeof Base.lineNumbers === "number"
					? Base.lineNumbers
					: 1,

		originalIndentSize: IndentSize,

		tabSize: TabSize,
	};
};
