/**
 * # Cocoon/Source/Protocol/Reverse/Language/Feature/Function/LanguageFeatureResolveRoute.ts: LanguageFeatureResolveRoute.
 *
 * @module Protocol/Reverse/Language/Feature/Function/LanguageFeatureResolveRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import HandleOf from "../../../Core/Identity/Function/HandleOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import LanguageArgumentsOf from "../../Function/LanguageArgumentsOf.js";

// ============================================================================
// BEGIN language-feature resolve/release and inline-completion lifecycle
// ============================================================================

/**
 * Forwards one two-phase resolve call to `ExtHostLanguageFeatures`. Mountain
 * sends `[handle, idOrSymbol]`; the extHost method is
 * `$resolve*(handle, idOrSymbol, token)`.
 */

export default (Method: string): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: Method,

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(Payload, Method);

			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			return Target[Method](
				Handle,

				...Args.slice(1),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostLanguageFeatures",
	};
};
