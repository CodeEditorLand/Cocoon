/**
 * # Cocoon/Source/Protocol/Reverse/Language/Feature/Function/LfSetWordDefinitionsRoute.ts: LfSetWordDefinitionsRoute.
 *
 * @module Protocol/Reverse/Language/Feature/Function/LfSetWordDefinitionsRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackFirstOf from "../../../Workbench/Helper/Function/CallbackFirstOf.js";

/** LF word-definitions route (notification). */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$setWordDefinitions",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = Array.isArray(Payload)
				? Payload[0]
				: CallbackFirstOf(Payload, 0, [
						"wordDefinitions",

						"definitions",
					]);

			const Definitions = Array.isArray(Raw) ? Raw : [];

			const Features = ProxyOf(State, "ExtHostLanguageFeatures");

			await Features.$setWordDefinitions(Definitions);
		},

		Shape: "ExtHostLanguageFeatures",
	};
};
