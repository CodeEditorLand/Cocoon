/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingConfigureRunProfileRoute.ts: TestingConfigureRunProfileRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingConfigureRunProfileRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import ControllerIDOf from "../../../../../Testing/Function/ControllerIDOf.js";
import ProfileIDOf from "../../../../../Testing/Function/ProfileIDOf.js";

/** Builds the `test.configureRunProfile` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$configureRunProfile",

		Run: async (Payload: any, State: ReverseState) => {
			return ProxyOf(State, "ExtHostTesting").$configureRunProfile(
				ControllerIDOf(Payload, "test.configureRunProfile"),

				ProfileIDOf(Payload, "test.configureRunProfile"),
			);
		},

		Shape: "ExtHostTesting",
	};
};
