/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CallbackBooleanOr.ts: CallbackBooleanOr.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CallbackBooleanOr
 */

/** Reads a boolean-ish value (`true`, `1`, `"true"`) with a default. */

export default (Value: any, Fallback: boolean): boolean => {

	if (typeof Value === "boolean") return Value;

	if (typeof Value === "number") return Value !== 0;

	if (typeof Value === "string") return Value === "true" || Value === "1";

	return Fallback;
};
