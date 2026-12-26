/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackTextOf.ts: ExtHostCallbackTextOf.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Helper/Function/ExtHostCallbackTextOf
 */

/** Coerces a string-ish payload value (URI objects included). */

export default (Value: any): string => {

	if (typeof Value === "string") {
		return Value;
	}

	if (typeof Value === "number" || typeof Value === "boolean") {
		return String(Value);
	}

	if (Value && typeof Value === "object") {
		for (const Key of [
			"external",

			"value",

			"path",

			"fsPath",

			"id",

			"handle",
		]) {
			if (typeof Value[Key] === "string") {
				return Value[Key];
			}
		}
	}

	return "";
};
