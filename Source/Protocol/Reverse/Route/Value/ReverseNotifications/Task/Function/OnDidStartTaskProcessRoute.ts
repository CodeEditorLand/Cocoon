/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Task/Function/OnDidStartTaskProcessRoute.ts: OnDidStartTaskProcessRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Task/Function/OnDidStartTaskProcessRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import UnwrapValue from "../../../../../Core/Identity/Function/UnwrapValue.js";

/** Builds the `ExtHostTaskService$onDidStartTaskProcess` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidStartTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			await ProxyOf(State, "ExtHostTask").$onDidStartTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	};
};
