/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CallbackFirstOf.ts: CallbackFirstOf.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CallbackFirstOf
 */

import CallbackArgumentOf from "./CallbackArgumentOf.js";

/** Reads the first defined named argument from a list of aliases. */

export default (Payload: any, Index: number, Keys: string[]): any => {

	for (const Key of Keys) {
		const Value = CallbackArgumentOf(Payload, Index, Key);

		if (Value !== undefined) return Value;
	}

	return undefined;
};
