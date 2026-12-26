/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/TestRequestsOf.ts: TestRequestsOf.
 *
 * @module Protocol/Reverse/Testing/Function/TestRequestsOf
 */

/** Normalizes a testing request payload into the ext-host request array. */

export default (Payload: any): any[] => {

	if (Array.isArray(Payload)) return Payload;

	if (Array.isArray(Payload?.requests)) return Payload.requests;

	if (Array.isArray(Payload?.reqs)) return Payload.reqs;

	if (Payload && typeof Payload === "object") return [Payload];

	return [];
};
