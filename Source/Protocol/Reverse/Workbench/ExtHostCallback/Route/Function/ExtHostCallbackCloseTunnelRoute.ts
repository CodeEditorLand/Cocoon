/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackCloseTunnelRoute.ts: ExtHostCallbackCloseTunnelRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackCloseTunnelRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackBoolOf from "../../Helper/Function/ExtHostCallbackBoolOf.js";

/** Builds the `ExtHostTunnelService.$closeTunnel(remote, silent)` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$closeTunnel",

		Run: async (Payload: any, State: ReverseState) => {
			const RawRemote = ExtHostCallbackArgumentOf(Payload, 0, "remote");

			const Remote =
				RawRemote && typeof RawRemote === "object"
					? RawRemote
					: Payload &&
						  typeof Payload === "object" &&
						  ("host" in Payload || "port" in Payload)
						? Payload
						: {};

			const Silent = ExtHostCallbackBoolOf(
				ExtHostCallbackArgumentOf(Payload, 1, "silent"),

				false,
			);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			await Tunnels.$closeTunnel(Remote, Silent);

			return undefined;
		},

		Shape: "ExtHostTunnelService",
	};
};
