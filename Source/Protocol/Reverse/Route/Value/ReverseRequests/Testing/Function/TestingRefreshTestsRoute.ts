/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingRefreshTestsRoute.ts: TestingRefreshTestsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingRefreshTestsRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";
import ControllerIDOf from "../../../../../Testing/Function/ControllerIDOf.js";

/** Builds the `test.refreshTests` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$refreshTests",

		Run: async (Payload: any, State: ReverseState) => {
			return ProxyOf(State, "ExtHostTesting").$refreshTests(
				ControllerIDOf(Payload, "test.refreshTests"),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	};
};
