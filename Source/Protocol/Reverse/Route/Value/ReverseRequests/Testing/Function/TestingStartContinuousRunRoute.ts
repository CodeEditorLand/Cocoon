/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingStartContinuousRunRoute.ts: TestingStartContinuousRunRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingStartContinuousRunRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";
import TestRequestsOf from "../../../../../Testing/Function/TestRequestsOf.js";

/** Builds the `test.startContinuousRun` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$startContinuousRun",

		Run: async (Payload: any, State: ReverseState) => {
			// The ext-host method resolves only when the run's cancellation
			// token fires. Hold the reverse request open with the per-request
			// token so Mountain's `CancelOperation` cancels the ext-host
			// continuous run and releases this route with the ext host's
			// per-request result envelope.
			return ProxyOf(State, "ExtHostTesting").$startContinuousRun(
				TestRequestsOf(Payload),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	};
};
