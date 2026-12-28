/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/LanguageContextOf.ts: LanguageContextOf.
 *
 * @module Protocol/Reverse/Language/Function/LanguageContextOf
 */

/** Coerces a missing context argument to an empty object. */

export default (Value: any): any => {

	return Value && typeof Value === "object" && !Array.isArray(Value)

		? Value
		: {};
};
