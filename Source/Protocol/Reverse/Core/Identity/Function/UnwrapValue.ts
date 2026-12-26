/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/UnwrapValue.ts: UnwrapValue.
 *
 * @module Protocol/Reverse/Core/Identity/Function/UnwrapValue
 */

/** Unwraps a one-element positional payload (`[value]` -> `value`). */

export default (Payload: any): any => {

	return Array.isArray(Payload) && Payload.length === 1
		? Payload[0]
		: Payload;
};
