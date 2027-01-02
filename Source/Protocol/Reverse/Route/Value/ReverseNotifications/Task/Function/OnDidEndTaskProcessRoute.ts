/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Task/Function/OnDidEndTaskProcessRoute.ts: OnDidEndTaskProcessRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Task/Function/OnDidEndTaskProcessRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import UnwrapValue from "../../../../../Core/Identity/Function/UnwrapValue.js";

/** Builds the `ExtHostTaskService$onDidEndTaskProcess` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidEndTaskProcess",

		Run: async (Payload: any, State: ReverseState) => {
			const Value = UnwrapValue(Payload) ?? {};

			await ProxyOf(State, "ExtHostTask").$onDidEndTaskProcess(Value);

			return undefined;
		},

		Shape: "ExtHostTask",
	};
};
