/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthFirstOf.ts: CommentsLfAuthFirstOf.
 *
 * @module Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthFirstOf
 */

import CommentsLfAuthArgumentOf from "./CommentsLfAuthArgumentOf.js";

/** Reads the first defined named argument from a list of aliases. */

export default (
	Payload: any,

	Index: number,

	Keys: string[],
): any => {

	for (const Key of Keys) {
		const Value = CommentsLfAuthArgumentOf(Payload, Index, Key);

		if (Value !== undefined) return Value;
	}

	return undefined;
};
