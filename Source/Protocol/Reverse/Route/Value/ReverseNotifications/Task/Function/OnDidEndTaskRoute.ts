/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Task/Function/OnDidEndTaskRoute.ts: OnDidEndTaskRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Task/Function/OnDidEndTaskRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `ExtHostTaskService$onDidEndTask` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$OnDidEndTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			await ProxyOf(State, "ExtHostTask").$OnDidEndTask(Args[0], Args[1]);

			return undefined;
		},

		Shape: "ExtHostTask",
	};
};
