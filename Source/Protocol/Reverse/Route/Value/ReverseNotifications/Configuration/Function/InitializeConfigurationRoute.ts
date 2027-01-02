/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Configuration/Function/InitializeConfigurationRoute.ts: InitializeConfigurationRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Configuration/Function/InitializeConfigurationRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import ApplyInitializedConfiguration from "../../../../../Configuration/Function/ApplyInitializedConfiguration.js";
import ConfigurationDataPayloadOf from "../../../../../Configuration/Function/ConfigurationDataPayloadOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";

/** Builds the `$initializeConfiguration` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$initializeConfiguration",

		Run: async (Payload: any, State: ReverseState) => {
			const Data = ConfigurationDataPayloadOf(Payload);

			if (!Data) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingConfiguration:$initializeConfiguration",
				);
			}

			await ApplyInitializedConfiguration(State, Data);

			return undefined;
		},

		Shape: "ExtHostConfiguration",
	};
};
