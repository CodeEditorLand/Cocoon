/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Function/DebugSendDebugAdapterMessageRoute.ts: DebugSendDebugAdapterMessageRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Function/DebugSendDebugAdapterMessageRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugAdapterMessageOf from "../../../../../Debug/Function/DebugAdapterMessageOf.js";

/** Builds the `ExtHostDebug$sendDAMessage` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,

				"ExtHostDebug$sendDAMessage",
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
