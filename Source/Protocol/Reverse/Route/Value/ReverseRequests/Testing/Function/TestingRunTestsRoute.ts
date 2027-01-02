/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingRunTestsRoute.ts: TestingRunTestsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingRunTestsRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";
import TestRequestsOf from "../../../../../Testing/Function/TestRequestsOf.js";

/** Builds the `test.runTests` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$runControllerTests",

		Run: async (Payload: any, State: ReverseState) => {
			return ProxyOf(State, "ExtHostTesting").$runControllerTests(
				TestRequestsOf(Payload),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	};
};
