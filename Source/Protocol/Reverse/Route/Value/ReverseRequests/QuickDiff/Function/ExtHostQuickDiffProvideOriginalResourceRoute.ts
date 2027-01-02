/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/QuickDiff/Function/ExtHostQuickDiffProvideOriginalResourceRoute.ts: ExtHostQuickDiffProvideOriginalResourceRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/QuickDiff/Function/ExtHostQuickDiffProvideOriginalResourceRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import SCMHandleOf from "../../../../../Core/Identity/Function/SCMHandleOf.js";
import URIOf from "../../../../../Core/Identity/Function/URIOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `ExtHostQuickDiff$provideOriginalResource` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideOriginalResource",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostQuickDiff$provideOriginalResource";

			const Handle = SCMHandleOf(Payload, Method);

			const URI = URIOf(Payload, Method);

			return ProxyOf(State, "ExtHostQuickDiff").$provideOriginalResource(
				Handle,

				URI,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostQuickDiff",
	};
};
