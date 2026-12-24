/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackTunnelsChangedRoute.ts: ExtHostCallbackTunnelsChangedRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackTunnelsChangedRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `ExtHostTunnelService.$onDidTunnelsChange()` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidTunnelsChange",

		Run: async (_Payload: any, State: ReverseState) => {
			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			await Tunnels.$onDidTunnelsChange();

			return undefined;
		},

		Shape: "ExtHostTunnelService",
	};
};
