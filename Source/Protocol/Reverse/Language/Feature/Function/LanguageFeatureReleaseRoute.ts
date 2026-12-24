/**
 * # Cocoon/Source/Protocol/Reverse/Language/Feature/Function/LanguageFeatureReleaseRoute.ts: LanguageFeatureReleaseRoute.
 *
 * @module Protocol/Reverse/Language/Feature/Function/LanguageFeatureReleaseRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import HandleOf from "../../../Core/Identity/Function/HandleOf.js";

import LanguageArgumentsOf from "../../Function/LanguageArgumentsOf.js";

/**
 * Forwards one `$release*` notification to `ExtHostLanguageFeatures`. Mountain
 * sends `[handle, id]`; the extHost method is `$release*(handle, id)`.
 */

export default (Method: string): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: Method,

		Run: async (Payload: any, State: ReverseState) => {
			const Args = LanguageArgumentsOf(Payload, Method);

			const Handle = HandleOf({ handle: Args[0] }, Method);

			const Target = ProxyOf(State, "ExtHostLanguageFeatures");

			await Target[Method](Handle, Args[1]);

			return undefined;
		},

		Shape: "ExtHostLanguageFeatures",
	};
};
