/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingGetRelatedCodeRoute.ts: TestingGetRelatedCodeRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingGetRelatedCodeRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";
import TestIDOf from "../../../../../Testing/Function/TestIDOf.js";

/** Builds the `test.getRelatedCode` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$getCodeRelatedToTest",

		Run: async (Payload: any, State: ReverseState) => {
			return ProxyOf(State, "ExtHostTesting").$getCodeRelatedToTest(
				TestIDOf(Payload, "test.getRelatedCode"),

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	};
};
