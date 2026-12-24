/**
 * # Cocoon/Source/Protocol/Reverse/UriOpener/Function/UriOpenerRequestRoute.ts: UriOpenerRequestRoute.
 *
 * @module Protocol/Reverse/UriOpener/Function/UriOpenerRequestRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

/** Builds one request route on `ExtHostUriOpeners`. */

export default (
	Proxy: string,

	Build: (Payload: any) => unknown[],): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy,

		Run: async (Payload: any, State: ReverseState) => {
			const Openers = ProxyOf(State, "ExtHostUriOpeners");

			return Openers[Proxy](...Build(Payload));
		},

		Shape: "ExtHostUriOpeners",
	};
};
