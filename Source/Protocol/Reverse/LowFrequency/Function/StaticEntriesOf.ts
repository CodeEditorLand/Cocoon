/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Function/StaticEntriesOf.ts: StaticEntriesOf.
 *
 * @module Protocol/Reverse/LowFrequency/Function/StaticEntriesOf
 */

import LowFrequencyArgumentOf from "./LowFrequencyArgumentOf.js";

/** Normalizes the `$acceptStaticEntries` added list. */

export default (Payload: any): any[] => {

	if (Array.isArray(Payload)) {
		return Array.isArray(Payload[0]) ? Payload[0] : Payload;
	}

	const Raw =
		LowFrequencyArgumentOf(Payload, 0, "added") ??
		LowFrequencyArgumentOf(Payload, 0, "entries") ??
		Payload?.items;

	return Array.isArray(Raw) ? Raw : [];
};
