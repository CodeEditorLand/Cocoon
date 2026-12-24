/**
 * # Cocoon/Source/Protocol/Reverse/Language/Feature/Function/LanguageFeatureInlineRoute.ts: LanguageFeatureInlineRoute.
 *
 * @module Protocol/Reverse/Language/Feature/Function/LanguageFeatureInlineRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import HandleOf from "../../../Core/Identity/Function/HandleOf.js";

import LanguageArgumentsOf from "../../Function/LanguageArgumentsOf.js";

/**
 * Forwards one `$handleInlineCompletion*` / `$freeInlineCompletionsList`
 * notification to `ExtHostLanguageFeatures`. Mountain sends the exact
 * positional arguments after the handle, which the route splices through.
 */

export default (Method: string): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: Method,

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(Payload, Method);

			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			await Target[Method](Handle, ...Args.slice(1));

			return undefined;
		},

		Shape: "ExtHostLanguageFeatures",
	};
};
