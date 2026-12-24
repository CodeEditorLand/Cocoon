/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Link/Function/LinkPresentationRulesRoute.ts: LinkPresentationRulesRoute.
 *
 * @module Protocol/Reverse/Workbench/Link/Function/LinkPresentationRulesRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackFirstOf from "../../Helper/Function/CallbackFirstOf.js";

/** Link-presentation rules route (notification). */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptLinkPresentationRules",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = Array.isArray(Payload)
				? Payload[0]
				: CallbackFirstOf(Payload, 0, [
						"rules",

						"linkPresentationRules",
					]);

			const Rules = Array.isArray(Raw) ? Raw : [];

			const DataChannels = ProxyOf(State, "ExtHostDataChannels");

			await DataChannels.$acceptLinkPresentationRules(Rules);
		},

		Shape: "ExtHostDataChannels",
	};
};
