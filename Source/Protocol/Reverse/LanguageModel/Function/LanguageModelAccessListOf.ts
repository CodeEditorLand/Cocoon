/**
 * # Cocoon/Source/Protocol/Reverse/LanguageModel/Function/LanguageModelAccessListOf.ts: LanguageModelAccessListOf.
 *
 * @module Protocol/Reverse/LanguageModel/Function/LanguageModelAccessListOf
 */

import LanguageModelArgumentOf from "./LanguageModelArgumentOf.js";

/** Normalizes the `$updateModelAccesslist` payload into the entry array. */

export default (Payload: any): any[] => {

	if (Array.isArray(Payload)) {
		return Payload.length === 1 && Array.isArray(Payload[0])

			? Payload[0]
			: Payload;
	}

	const Raw = LanguageModelArgumentOf(Payload, 0, "data") ?? Payload?.value;

	return Array.isArray(Raw) ? Raw : [];
};
