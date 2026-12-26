/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Function/SCMHistoryRequestRoute.ts: SCMHistoryRequestRoute.
 *
 * @module Protocol/Reverse/SCM/History/Function/SCMHistoryRequestRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds one request route that calls an `ExtHostSCM` method. */

export default (
	Method: string,

	Proxy: string,

	Build: (Payload: any, Method: string) => any[],
): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy,

		Run: async (Payload: any, State: ReverseState) => {
			return ProxyOf(State, "ExtHostSCM")[Proxy](
				...Build(Payload, Method),
			);
		},

		Shape: "ExtHostSCM",
	};
};
