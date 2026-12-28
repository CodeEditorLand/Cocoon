/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorPositionOf.ts: CustomEditorPositionOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorPositionOf
 */

/** Reads a non-negative editor-group position, defaulting to `0`. */

export default (Value: any): number => {

	return typeof Value === "number" && Number.isFinite(Value) && Value >= 0
		? Value
		: 0;
};
