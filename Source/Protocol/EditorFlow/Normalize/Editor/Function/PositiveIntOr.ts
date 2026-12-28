/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Editor/Function/PositiveIntOr.ts: PositiveIntOr.
 *
 * @module Protocol/EditorFlow/Normalize/Editor/Function/PositiveIntOr
 */

/** Reads a finite positive integer option with a fallback. */

export default (Value: any, Fallback: number): number => {

	return typeof Value === "number" && Number.isFinite(Value) && Value > 0
		? Math.floor(Value)

		: Fallback;
};
