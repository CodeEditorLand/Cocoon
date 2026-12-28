/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Function/FolderLocationsOf.ts: FolderLocationsOf.
 *
 * @module Protocol/Reverse/LowFrequency/Function/FolderLocationsOf
 */

import LowFrequencyArgumentOf from "./LowFrequencyArgumentOf.js";

/** Normalizes the `$acceptWorkspaceFolderLocations` data list. */

export default (Payload: any): any[] => {

	if (Array.isArray(Payload)) {
		return Array.isArray(Payload[0]) ? Payload[0] : Payload;
	}

	const Raw =
		LowFrequencyArgumentOf(Payload, 0, "data") ??
		LowFrequencyArgumentOf(Payload, 0, "locations") ??
		LowFrequencyArgumentOf(Payload, 0, "folders") ??
		Payload?.items;

	if (Array.isArray(Raw)) return Raw;

	return Raw && typeof Raw === "object" ? [Raw] : [];
};
