/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/ConfigurationDataOf.ts: ConfigurationDataOf.
 *
 * @module Protocol/Reverse/Configuration/Function/ConfigurationDataOf
 */

import { NormalizeConfigurationData } from "../../../InitData.js";

/** Extracts a full, normalized `IConfigurationInitData` from a payload. */

export default (Payload: any): any => {

	const Candidate =
		Payload?.configuration ??
		Payload?.data ??
		(Payload &&
		typeof Payload === "object" &&
		!Array.isArray(Payload) &&
		(Payload.defaults !== undefined ||
			Payload.userLocal !== undefined ||
			Payload.workspace !== undefined)
			? Payload
			: undefined);

	if (
		!Candidate ||
		typeof Candidate !== "object" ||
		Array.isArray(Candidate)
	) {
		return undefined;
	}

	return NormalizeConfigurationData(Candidate);
};
