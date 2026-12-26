/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Link/Function/LinkPresentationAcceptRoute.ts: LinkPresentationAcceptRoute.
 *
 * @module Protocol/Reverse/Workbench/Link/Function/LinkPresentationAcceptRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackArgumentOf from "../../Helper/Function/CallbackArgumentOf.js";

import CallbackFirstOf from "../../Helper/Function/CallbackFirstOf.js";

import CallbackHandleOf from "../../Helper/Function/CallbackHandleOf.js";

/** Link-presentation data route (notification). */

export default (): ReverseRoute => {

	return {
		Kind: "Notification",

		Proxy: "$acceptLinkPresentation",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CallbackHandleOf(
				CallbackFirstOf(Payload, 0, ["handle"]),

				"$acceptLinkPresentation",
			);

			const Data = CallbackArgumentOf(Payload, 1, "data");

			await ProxyOf(State, "ExtHostDataChannels").$acceptLinkPresentation(
				Handle,

				Data,
			);
		},

		Shape: "ExtHostDataChannels",
	};
};
