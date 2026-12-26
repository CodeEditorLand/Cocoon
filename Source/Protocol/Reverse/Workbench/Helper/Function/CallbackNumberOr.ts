/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CallbackNumberOr.ts: CallbackNumberOr.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CallbackNumberOr
 */

/** Coerces an optional numeric value (version, symbol id, state id). */

export default (Value: any, Fallback: number): number => {

	const Raw =
		typeof Value === "string" && /^-?\d+$/.test(Value)

			? Number(Value)

			: Value;

	return typeof Raw === "number" && Number.isFinite(Raw) ? Raw : Fallback;
};
