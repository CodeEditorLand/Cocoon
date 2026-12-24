/**
 * # Cocoon/Source/Protocol/Reverse/Language/Feature/Function/LfUnificationStateRoute.ts: LfUnificationStateRoute.
 *
 * @module Protocol/Reverse/Language/Feature/Function/LfUnificationStateRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

/** LF inline-completions unification-state route (notification). */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptInlineCompletionsUnificationState",

		Run: async (Payload: any, State: ReverseState) => {
			const StateValue = Array.isArray(Payload)
				? Payload[0]
				: !Payload || typeof Payload !== "object"
					? Payload
					: "state" in Payload
						? Payload.state
						: Payload;

			const Features = ProxyOf(State, "ExtHostLanguageFeatures");

			await Features.$acceptInlineCompletionsUnificationState(StateValue);
		},

		Shape: "ExtHostLanguageFeatures",
	};
};
