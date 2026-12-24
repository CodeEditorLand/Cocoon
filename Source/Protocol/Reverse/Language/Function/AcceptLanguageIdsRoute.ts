/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/AcceptLanguageIdsRoute.ts: AcceptLanguageIdsRoute.
 *
 * @module Protocol/Reverse/Language/Function/AcceptLanguageIdsRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import LanguageIdsOf from "./LanguageIdsOf.js";

/** Builds the shared `$acceptLanguageIds` notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptLanguageIds",

		Run: async (Payload: any, State: ReverseState) => {
			const Ids = LanguageIdsOf(Payload, "$acceptLanguageIds");

			const Languages = ProxyOf(State, "ExtHostLanguages");

			await Languages.$acceptLanguageIds(Ids);

			return undefined;
		},

		Shape: "ExtHostLanguages",
	};
};
