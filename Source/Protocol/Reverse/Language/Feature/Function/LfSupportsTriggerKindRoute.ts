/**
 * # Cocoon/Source/Protocol/Reverse/Language/Feature/Function/LfSupportsTriggerKindRoute.ts: LfSupportsTriggerKindRoute.
 *
 * @module Protocol/Reverse/Language/Feature/Function/LfSupportsTriggerKindRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackFirstOf from "../../../Workbench/Helper/Function/CallbackFirstOf.js";

import CallbackHandleOf from "../../../Workbench/Helper/Function/CallbackHandleOf.js";

/** LF new-symbol-names trigger-kind probe route (request). */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$supportsAutomaticNewSymbolNamesTriggerKind",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CallbackHandleOf(
				CallbackFirstOf(Payload, 0, ["handle"]),

				"$supportsAutomaticNewSymbolNamesTriggerKind",
			);

			const Features = ProxyOf(State, "ExtHostLanguageFeatures");

			return Features.$supportsAutomaticNewSymbolNamesTriggerKind(Handle);
		},

		Shape: "ExtHostLanguageFeatures",
	};
};
