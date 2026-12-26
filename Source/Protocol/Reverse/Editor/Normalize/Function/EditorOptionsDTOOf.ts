/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Normalize/Function/EditorOptionsDTOOf.ts: EditorOptionsDTOOf.
 *
 * @module Protocol/Reverse/Editor/Normalize/Function/EditorOptionsDTOOf
 */

/** Builds a complete vanilla `TextEditorOptions` DTO from Mountain's options. */

export default (Value: any): any => {

	const Raw =
		Value && typeof Value === "object" && !Array.isArray(Value)

			? Value
			: {};

	const TabSize =
		typeof Raw.tabSize === "number" &&
		Number.isFinite(Raw.tabSize) &&
		Raw.tabSize > 0
			? Math.floor(Raw.tabSize)

			: 4;

	const IndentRaw = Raw.indentSize ?? Raw.originalIndentSize ?? TabSize;

	const IndentSize =
		typeof IndentRaw === "number" &&
		Number.isFinite(IndentRaw) &&
		IndentRaw > 0
			? Math.floor(IndentRaw)

			: TabSize;

	return {
		cursorStyle: typeof Raw.cursorStyle === "number" ? Raw.cursorStyle : 1,

		indentSize: IndentSize,

		insertSpaces:
			typeof Raw.insertSpaces === "boolean" ? Raw.insertSpaces : true,

		lineNumbers: typeof Raw.lineNumbers === "number" ? Raw.lineNumbers : 1,

		originalIndentSize: IndentSize,

		tabSize: TabSize,
	};
};
