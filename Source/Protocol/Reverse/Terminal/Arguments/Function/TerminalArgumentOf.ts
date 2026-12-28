/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/TerminalArgumentOf.ts: TerminalArgumentOf.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/TerminalArgumentOf
 */

/** Reads a terminal reverse argument from a positional array or object payload. */

export default (
	Payload: any,

	Index: number,
	...Keys: string[]
): any => {

	if (Array.isArray(Payload)) return Payload[Index];

	if (Payload && typeof Payload === "object") {
		for (const Key of Keys) {
			if (Payload[Key] !== undefined) return Payload[Key];
		}
	}

	return undefined;
};
