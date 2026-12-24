/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Link/Function/LinkPresentationCreateWatcherRoute.ts: LinkPresentationCreateWatcherRoute.
 *
 * @module Protocol/Reverse/Workbench/Link/Function/LinkPresentationCreateWatcherRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackFirstOf from "../../Helper/Function/CallbackFirstOf.js";

import CallbackHandleOf from "../../Helper/Function/CallbackHandleOf.js";

import CallbackUriOf from "../../Helper/Function/CallbackUriOf.js";

/** Link-presentation watcher creation route (request). */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$createLinkPresentationWatcher",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$createLinkPresentationWatcher";

			const Handle = CallbackHandleOf(
				CallbackFirstOf(Payload, 0, ["handle"]),

				Method,
			);

			const ProviderHandle = CallbackHandleOf(
				CallbackFirstOf(Payload, 1, ["providerHandle", "providerId"]),

				Method,
			);

			const Resource = CallbackUriOf(
				CallbackFirstOf(Payload, 2, ["resource", "uri"]),

				Method,
			);

			const DataChannels = ProxyOf(State, "ExtHostDataChannels");

			return DataChannels.$createLinkPresentationWatcher(
				Handle,

				ProviderHandle,

				Resource,
			);
		},

		Shape: "ExtHostDataChannels",
	};
};
