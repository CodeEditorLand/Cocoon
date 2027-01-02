/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Configuration/Function/AcceptConfigurationChangedRoute.ts: AcceptConfigurationChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Configuration/Function/AcceptConfigurationChangedRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import ApplyAcceptedConfiguration from "../../../../../Configuration/Function/ApplyAcceptedConfiguration.js";
import ConfigurationChangePayloadOf from "../../../../../Configuration/Function/ConfigurationChangePayloadOf.js";
import ConfigurationDataPayloadOf from "../../../../../Configuration/Function/ConfigurationDataPayloadOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";

/** Builds the `$acceptConfigurationChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptConfigurationChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Data = ConfigurationDataPayloadOf(Payload);

			if (!Data) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:$acceptConfigurationChanged",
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
