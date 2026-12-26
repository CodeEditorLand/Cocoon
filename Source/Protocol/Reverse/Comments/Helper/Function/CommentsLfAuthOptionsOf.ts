/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthOptionsOf.ts: CommentsLfAuthOptionsOf.
 *
 * @module Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthOptionsOf
 */

/** Normalizes an options argument to a plain object. */

export default (Value: any): Record<string, any> => {

	return Value && typeof Value === "object" && !Array.isArray(Value)

		? { ...Value }

		: {};
};
