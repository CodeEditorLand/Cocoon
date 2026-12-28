/**
 * # Cocoon/Source/Protocol/Reverse/LowFrequency/Function/ResolveVariablesArgsOf.ts: ResolveVariablesArgsOf.
 *
 * @module Protocol/Reverse/LowFrequency/Function/ResolveVariablesArgsOf
 */

import LowFrequencyArgumentOf from "./LowFrequencyArgumentOf.js";

/** Normalizes the `$resolveVariables` workspace folder and resolve set. */

export default (Payload: any): any[] => {

	return [
		LowFrequencyArgumentOf(Payload, 0, "workspaceFolder") ??
			LowFrequencyArgumentOf(Payload, 0, "folder"),

		LowFrequencyArgumentOf(Payload, 1, "toResolve") ??
			LowFrequencyArgumentOf(Payload, 1, "resolve") ??
			(Payload && typeof Payload === "object" && !Array.isArray(Payload)
				? (Payload.toResolve ?? Payload.resolve)
				: undefined),
	];
};
