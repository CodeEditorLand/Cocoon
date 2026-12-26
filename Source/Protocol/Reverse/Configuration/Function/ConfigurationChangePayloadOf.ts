/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/ConfigurationChangePayloadOf.ts: ConfigurationChangePayloadOf.
 *
 * @module Protocol/Reverse/Configuration/Function/ConfigurationChangePayloadOf
 */

import ConfigurationChangeOf from "./ConfigurationChangeOf.js";

/** Extracts a change from object or positional payloads. */

const Fn = function (Payload: any): {

	keys: any[];

	overrides: any[];
} {

	if (Array.isArray(Payload)) {
		const Change = Payload[1];

		if (Array.isArray(Change)) {
			return { keys: [...Change], overrides: [] };
		}

		return {
			keys: Array.isArray(Change?.keys) ? [...Change.keys] : [],

			overrides: Array.isArray(Change?.overrides)

				? [...Change.overrides]
				: [],
		};
	}

	if (Payload && typeof Payload === "object") {
		if (Array.isArray(Payload.arguments)) {
			return Fn(Payload.arguments);
		}

		if (Array.isArray(Payload.args)) {
			return Fn(Payload.args);
		}
	}

	return ConfigurationChangeOf(Payload);
};

export default Fn;
