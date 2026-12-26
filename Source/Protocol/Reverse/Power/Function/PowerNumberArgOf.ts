/**
 * # Cocoon/Source/Protocol/Reverse/Power/Function/PowerNumberArgOf.ts: PowerNumberArgOf.
 *
 * @module Protocol/Reverse/Power/Function/PowerNumberArgOf
 */

import PowerArgumentOf from "./PowerArgumentOf.js";

/** Normalizes a numeric speed limit from a payload (default `0`). */

export default (Payload: any, Key: string): number => {

	const Raw = PowerArgumentOf(Payload, 0, Key);

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (
		typeof Raw === "string" &&
		Raw.length > 0 &&
		Number.isFinite(Number(Raw))
	) {
		return Number(Raw);
	}

	return 0;
};
