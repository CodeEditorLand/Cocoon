/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/ExtHostSCMProvideSecondaryOriginalResourceRoute.ts: ExtHostSCMProvideSecondaryOriginalResourceRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/SCM/Function/ExtHostSCMProvideSecondaryOriginalResourceRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import SCMHandleOf from "../../../../../Core/Identity/Function/SCMHandleOf.js";
import URIOf from "../../../../../Core/Identity/Function/URIOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `ExtHostSCM$provideSecondaryOriginalResource` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideSecondaryOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostSCM$provideSecondaryOriginalResource";

			const Handle = SCMHandleOf(Payload, Method);

			const URI = URIOf(Payload, Method);

			return ProxyOf(
				State,

				"ExtHostSCM",
			).$provideSecondaryOriginalResource(
				Handle,

				URI,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostSCM",
	};
};
