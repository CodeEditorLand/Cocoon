/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Function/VisibleChannelOf.ts: VisibleChannelOf.
 *
 * @module Protocol/Reverse/LowFrequency/Function/VisibleChannelOf
 */

import LowFrequencyArgumentOf from "./LowFrequencyArgumentOf.js";

/** Normalizes the `$setVisibleChannel` channel id. */

export default (Payload: any): string | null => {

	if (Payload === null || Payload === undefined) return null;

	if (typeof Payload === "string") return Payload;

	const Raw =
		LowFrequencyArgumentOf(Payload, 0, "channelId") ??
		LowFrequencyArgumentOf(Payload, 0, "channel") ??
		LowFrequencyArgumentOf(Payload, 0, "id");

	if (Raw === null || Raw === undefined) return null;

	return typeof Raw === "string" ? Raw : String(Raw);
};
