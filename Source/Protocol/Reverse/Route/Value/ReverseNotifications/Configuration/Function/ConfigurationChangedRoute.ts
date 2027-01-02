/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Configuration/Function/ConfigurationChangedRoute.ts: ConfigurationChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Configuration/Function/ConfigurationChangedRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import ApplyAcceptedConfiguration from "../../../../../Configuration/Function/ApplyAcceptedConfiguration.js";
import ConfigurationChangePayloadOf from "../../../../../Configuration/Function/ConfigurationChangePayloadOf.js";
import ConfigurationDataPayloadOf from "../../../../../Configuration/Function/ConfigurationDataPayloadOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";

/** Builds the `configuration.changed` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			// Never fall back to `State.Configuration`: a notification without
			// its own full snapshot must fail loudly instead of silently
			// re-accepting the previous value (which left extensions stale).
			const Data = ConfigurationDataPayloadOf(Payload);

			if (!Data) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:configuration.changed",
				);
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
