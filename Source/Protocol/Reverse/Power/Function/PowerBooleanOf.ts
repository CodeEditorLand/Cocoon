/**
 * # Cocoon/Source/Protocol/Reverse/Power/Function/PowerBooleanOf.ts: PowerBooleanOf.
 *
 * @module Protocol/Reverse/Power/Function/PowerBooleanOf
 */

import PowerArgumentOf from "./PowerArgumentOf.js";

/** Normalizes a boolean power flag (`isOnBattery`) from a payload. */

export default (Payload: any, Key: string): boolean => {

	const Raw = PowerArgumentOf(Payload, 0, Key);

	if (typeof Raw === "boolean") return Raw;

	if (typeof Raw === "string") return Raw === "true" || Raw === "1";

	if (typeof Raw === "number") return Raw !== 0;

	return false;
};
