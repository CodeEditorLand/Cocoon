/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/SyntaxHighlightingThemeChangedRoute.ts: SyntaxHighlightingThemeChangedRoute.
 *
 * @module Protocol/Reverse/Language/Function/SyntaxHighlightingThemeChangedRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the shared `$acceptSyntaxHighlightingThemeChanged` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptSyntaxHighlightingThemeChanged",

		Run: async (_Payload: any, State: ReverseState) => {
			const Languages = ProxyOf(State, "ExtHostLanguages");

			await Languages.$acceptSyntaxHighlightingThemeChanged();

			return undefined;
		},

		Shape: "ExtHostLanguages",
	};
};
