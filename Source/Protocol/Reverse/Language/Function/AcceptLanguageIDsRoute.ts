/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/AcceptLanguageIDsRoute.ts: AcceptLanguageIDsRoute.
 *
 * @module Protocol/Reverse/Language/Function/AcceptLanguageIDsRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import LanguageIDsOf from "./LanguageIDsOf.js";

/** Builds the shared `$acceptLanguageIds` notification route. */

export default (): ReverseRoute => {

	return {
		Kind: "Notification",

		Proxy: "$acceptLanguageIds",

		Run: async (Payload: any, State: ReverseState) => {
			const IDs = LanguageIDsOf(Payload, "$acceptLanguageIds");

			await ProxyOf(State, "ExtHostLanguages").$acceptLanguageIds(IDs);

			return undefined;
		},

		Shape: "ExtHostLanguages",
	};
};
