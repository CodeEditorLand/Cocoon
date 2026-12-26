/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthScopesOf.ts: CommentsLfAuthScopesOf.
 *
 * @module Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthScopesOf
 */

/** Normalizes a scopes argument to a string array. */

export default (Value: any): string[] => {

	return Array.isArray(Value)

		? Value.filter((Each: any): Each is string => typeof Each === "string")

		: [];
};
