/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Configuration/Function/ConfigurationChangeRoute.ts: ConfigurationChangeRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Configuration/Function/ConfigurationChangeRoute
 */

import ApplyAcceptedConfiguration from "../../../../../Configuration/Function/ApplyAcceptedConfiguration.js";
import ConfigurationChangePayloadOf from "../../../../../Configuration/Function/ConfigurationChangePayloadOf.js";
import ConfigurationDataPayloadOf from "../../../../../Configuration/Function/ConfigurationDataPayloadOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";

/** Builds the `configuration.change` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data = ConfigurationDataPayloadOf(Payload);

			if (!Data) {
				// Legacy keys-only sender: the provider write already sent the
				// full `configuration.changed`, so acknowledge without a
				// second accept/event. Never reuse `State.Configuration` here:
				// a keys-only payload must not masquerade as a full snapshot.
				return undefined;
			}

			await ApplyAcceptedConfiguration(
				State,

				Data,

				ConfigurationChangePayloadOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	};
};
