/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Function/TextSearchResultOf.ts: TextSearchResultOf.
 *
 * @module Protocol/Reverse/LowFrequency/Function/TextSearchResultOf
 */

import LowFrequencyArgumentOf from "./LowFrequencyArgumentOf.js";

/** Normalizes the `$handleTextSearchResult` result and request id. */

export default (Payload: any): any[] => {
	const Result =
		LowFrequencyArgumentOf(Payload, 0, "result") ??
		LowFrequencyArgumentOf(Payload, 0, "match") ??
		(Payload && typeof Payload === "object" && !Array.isArray(Payload)
			? Payload
			: undefined);

	const RequestId =
		LowFrequencyArgumentOf(Payload, 1, "requestId") ??
		LowFrequencyArgumentOf(Payload, 1, "id");

	return [Result, RequestId];
};
