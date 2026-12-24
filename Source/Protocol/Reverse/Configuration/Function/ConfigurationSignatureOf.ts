/**
 * # Cocoon/Source/Protocol/Reverse/Configuration/Function/ConfigurationSignatureOf.ts: ConfigurationSignatureOf.
 *
 * @module Protocol/Reverse/Configuration/Function/ConfigurationSignatureOf
 */

import StableConfigurationJson from "./StableConfigurationJson.js";

/** Signature of one `(configuration, change)` accept. */

export default (Data: any, Change: any): string => {
	return StableConfigurationJson({
		change: {
			keys: Array.isArray(Change?.keys) ? Change.keys : [],

			overrides: Array.isArray(Change?.overrides) ? Change.overrides : [],
		},

		configuration: Data,
	});
};
