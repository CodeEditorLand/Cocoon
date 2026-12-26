/**
 * # Cocoon/Source/Protocol/Reverse/Power/Function/PowerStateOf.ts: PowerStateOf.
 *
 * @module Protocol/Reverse/Power/Function/PowerStateOf
 */

import PowerArgumentOf from "./PowerArgumentOf.js";

/** Normalizes the thermal-state string from a payload. */

export default (Payload: any): string => {

	const Raw = PowerArgumentOf(Payload, 0, "state");

	return typeof Raw === "string" ? Raw : String(Raw ?? "");
};
