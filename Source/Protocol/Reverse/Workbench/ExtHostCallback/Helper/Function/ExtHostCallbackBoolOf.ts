/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackBoolOf.ts: ExtHostCallbackBoolOf.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackBoolOf
 */

/** Coerces a boolean-ish payload value. */

export default (Value: any, Fallback: boolean): boolean => {

	if (typeof Value === "boolean") {
		return Value;
	}

	if (typeof Value === "number") {
		return Value !== 0;
	}

	if (typeof Value === "string") {
		return Value === "true" || Value === "1";
	}

	return Fallback;
};
