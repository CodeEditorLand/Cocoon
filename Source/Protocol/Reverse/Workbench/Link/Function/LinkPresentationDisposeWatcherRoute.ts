/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Link/Function/LinkPresentationDisposeWatcherRoute.ts: LinkPresentationDisposeWatcherRoute.
 *
 * @module Protocol/Reverse/Workbench/Link/Function/LinkPresentationDisposeWatcherRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackFirstOf from "../../Helper/Function/CallbackFirstOf.js";

import CallbackHandleOf from "../../Helper/Function/CallbackHandleOf.js";

/** Link-presentation watcher disposal route (notification). */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$disposeLinkPresentationWatcher",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CallbackHandleOf(
				CallbackFirstOf(Payload, 0, ["handle"]),

				"$disposeLinkPresentationWatcher",
			);

			const DataChannels = ProxyOf(State, "ExtHostDataChannels");

			await DataChannels.$disposeLinkPresentationWatcher(Handle);
		},

		Shape: "ExtHostDataChannels",
	};
};
