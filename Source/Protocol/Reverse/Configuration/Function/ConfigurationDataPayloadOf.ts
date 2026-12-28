/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/ConfigurationDataPayloadOf.ts: ConfigurationDataPayloadOf.
 *
 * @module Protocol/Reverse/Configuration/Function/ConfigurationDataPayloadOf
 */

import ConfigurationDataOf from "./ConfigurationDataOf.js";

/** Extracts a full configuration from object or positional payloads. */

const Fn = function (Payload: any): any {

	if (Array.isArray(Payload)) {
		for (const Candidate of Payload) {
			const Data = ConfigurationDataOf(Candidate);

			if (Data) return Data;
		}

		return undefined;
	}

	if (Payload && typeof Payload === "object") {
		if (Array.isArray(Payload.arguments)) {
			return Fn(Payload.arguments);
		}

		if (Array.isArray(Payload.args)) {
			return Fn(Payload.args);
		}
	}

	return ConfigurationDataOf(Payload);
};

export default Fn;
