/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Function/ProviderArgumentOf.ts: ProviderArgumentOf.
 *
 * @module Protocol/Reverse/Provider/Function/ProviderArgumentOf
 */

/** Reads one positional or named payload argument. */

export default (Payload: any, Index: number, Key: string): any => {

	if (Array.isArray(Payload)) {
		return Payload[Index];
	}

	if (Payload && typeof Payload === "object" && Key in Payload) {
		return Payload[Key];
	}

	return undefined;
};
