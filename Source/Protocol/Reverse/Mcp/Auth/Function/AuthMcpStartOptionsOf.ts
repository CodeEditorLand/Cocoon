/**
 * # Cocoon/Source/Protocol/Reverse/Mcp/Auth/Function/AuthMcpStartOptionsOf.ts: AuthMcpStartOptionsOf.
 *
 * @module Protocol/Reverse/Mcp/Auth/Function/AuthMcpStartOptionsOf
 */

import AuthMcpArgumentOf from "./AuthMcpArgumentOf.js";

/** Normalizes `$startMcp` options from `opts`/`options` or flat fields. */

export default (Payload: any): any => {
	const Explicit =
		AuthMcpArgumentOf(Payload, 1, "opts") ??
		AuthMcpArgumentOf(Payload, 1, "options");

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
