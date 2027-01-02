/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Function/DebugServiceSendDebugAdapterMessageRoute.ts: DebugServiceSendDebugAdapterMessageRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Function/DebugServiceSendDebugAdapterMessageRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugAdapterMessageOf from "../../../../../Debug/Function/DebugAdapterMessageOf.js";

/** Builds the `ExtHostDebugService$sendDAMessage` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,

				"ExtHostDebugService$sendDAMessage",
			);

			await ProxyOf(State, "ExtHostDebugService").$sendDAMessage(
				Handle,

				Message,
			);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	};
};
