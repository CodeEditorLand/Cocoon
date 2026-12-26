/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackArrayOf.ts: ExtHostCallbackArrayOf.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackArrayOf
 */

/** Unwraps a `{ value: [...] }` envelope or a bare array into an array. */

export default (Value: any): any[] => {

	if (Array.isArray(Value)) {
		return Value;
	}

	if (Value && Array.isArray(Value.value)) {
		return Value.value;
	}

	return [];
};
