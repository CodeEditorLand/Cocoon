/**
 * # Cocoon/Source/Protocol/Reverse/MCP/Auth/Function/AuthMCPStartOptionsOf.ts: AuthMCPStartOptionsOf.
 *
 * @module Protocol/Reverse/MCP/Auth/Function/AuthMCPStartOptionsOf
 */

import AuthMCPArgumentOf from "./AuthMCPArgumentOf.js";

/** Normalizes `$startMcp` options from `opts`/`options` or flat fields. */

export default (Payload: any): any => {

	const Explicit =
		AuthMCPArgumentOf(Payload, 1, "opts") ??
		AuthMCPArgumentOf(Payload, 1, "options");

	if (Explicit && typeof Explicit === "object" && !Array.isArray(Explicit)) {
		return Explicit;
	}

	if (Payload && typeof Payload === "object" && !Array.isArray(Payload)) {
		const Options: Record<string, any> = {};

		for (const Key of ["launch", "defaultCwd", "errorOnUserInteraction"]) {
			if (Key in Payload) Options[Key] = Payload[Key];
		}

		return Options;
	}

	return {};
};
