/**
 * # Cocoon/Source/Protocol/Reverse/URIOpener/Function/URIOpenerRequestRoute.ts: URIOpenerRequestRoute.
 *
 * @module Protocol/Reverse/URIOpener/Function/URIOpenerRequestRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

/** Builds one request route on `ExtHostUriOpeners`. */

export default (
	Proxy: string,

	Build: (Payload: any) => unknown[],
): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy,

		Run: async (Payload: any, State: ReverseState) => {
			return ProxyOf(State, "ExtHostUriOpeners")[Proxy](
				...Build(Payload),
			);
		},

		Shape: "ExtHostUriOpeners",
	};
};
