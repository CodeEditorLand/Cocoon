/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/ExtHostSCMProvideOriginalResourceRoute.ts: ExtHostSCMProvideOriginalResourceRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/ExtHostSCMProvideOriginalResourceRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import SCMHandleOf from "../../../../../Core/Identity/Function/SCMHandleOf.js";
import URIOf from "../../../../../Core/Identity/Function/URIOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `ExtHostSCM$provideOriginalResource` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostSCM$provideOriginalResource";

			const Handle = SCMHandleOf(Payload, Method);

			const URI = URIOf(Payload, Method);

			return ProxyOf(State, "ExtHostSCM").$provideOriginalResource(
				Handle,

				URI,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	};
};
