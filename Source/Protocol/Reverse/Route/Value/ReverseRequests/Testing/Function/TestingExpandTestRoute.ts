/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingExpandTestRoute.ts: TestingExpandTestRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingExpandTestRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import LevelsOf from "../../../../../Testing/Function/LevelsOf.js";
import TestIDOf from "../../../../../Testing/Function/TestIDOf.js";

/** Builds the `test.expandTest` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$expandTest",

		Run: async (Payload: any, State: ReverseState) => {
			return ProxyOf(State, "ExtHostTesting").$expandTest(
				TestIDOf(Payload, "test.expandTest"),

				LevelsOf(Payload),
			);
		},

		Shape: "ExtHostTesting",
	};
};
