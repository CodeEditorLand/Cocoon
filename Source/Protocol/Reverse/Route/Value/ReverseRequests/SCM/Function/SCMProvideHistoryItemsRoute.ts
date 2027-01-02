/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/SCMProvideHistoryItemsRoute.ts: SCMProvideHistoryItemsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/SCMProvideHistoryItemsRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import SCMHandleOf from "../../../../../Core/Identity/Function/SCMHandleOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `scm.provideHistoryItems` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideHistoryItems",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = SCMHandleOf(Payload, "scm.provideHistoryItems");

			const Options = Payload?.options ?? Payload?.optionsDto ?? {};

			return ProxyOf(State, "ExtHostSCM").$provideHistoryItems(
				Handle,

				Options,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	};
};
