/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingRunControllerTestsRoute.ts: TestingRunControllerTestsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingRunControllerTestsRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import RunControllerTestsOf from "../../../../../Testing/Function/RunControllerTestsOf.js";

/** Builds the `ExtHostTesting$runControllerTests` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$runControllerTests",

		Run: async (Payload: any, State: ReverseState) =>
			RunControllerTestsOf(
				State,

				Payload,

				"ExtHostTesting$runControllerTests",
			),

		Shape: "ExtHostTesting",
	};
};
