/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Task/Function/OnDidStartTaskRoute.ts: OnDidStartTaskRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Task/Function/OnDidStartTaskRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `ExtHostTaskService$onDidStartTask` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidStartTask",

		Run: async (Payload: any, State: ReverseState) => {
			const Args = Array.isArray(Payload) ? Payload : [Payload];

			await ProxyOf(State, "ExtHostTask").$onDidStartTask(
				Args[0],

				Args[1] ?? 0,

				Args[2] ?? Args[0]?.task?.definition ?? {},

				Args[3],
			);

			return undefined;
		},

		Shape: "ExtHostTask",
	};
};
