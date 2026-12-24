/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Function/ScmHistoryRequestRoute.ts: ScmHistoryRequestRoute.
 *
 * @module Protocol/Reverse/SCM/History/Function/ScmHistoryRequestRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds one request route that calls an `ExtHostSCM` method. */

export default (
	Method: string,

	Proxy: string,

	Build: (Payload: any, Method: string) => any[],): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy,

		Run: async (Payload: any, State: ReverseState) => {
			const SCM = ProxyOf(State, "ExtHostSCM");

			return SCM[Proxy](...Build(Payload, Method));
		},

		Shape: "ExtHostSCM",
	};
};
