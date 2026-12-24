/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackCandidateFinderRoute.ts: ExtHostCallbackCandidateFinderRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackCandidateFinderRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackBoolOf from "../../Helper/Function/ExtHostCallbackBoolOf.js";

/** Builds the `ExtHostTunnelService.$registerCandidateFinder(enable)` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$registerCandidateFinder",

		Run: async (Payload: any, State: ReverseState) => {
			const Enable = ExtHostCallbackBoolOf(
				ExtHostCallbackArgumentOf(Payload, 0, "enable"),

				false,
			);

			const Tunnels = ProxyOf(State, "ExtHostTunnelService");

			await Tunnels.$registerCandidateFinder(Enable);

			return undefined;
		},

		Shape: "ExtHostTunnelService",
	};
};
