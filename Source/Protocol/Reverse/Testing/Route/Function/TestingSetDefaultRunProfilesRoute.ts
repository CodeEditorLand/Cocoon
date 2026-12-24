/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingSetDefaultRunProfilesRoute.ts: TestingSetDefaultRunProfilesRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingSetDefaultRunProfilesRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import TestingArgumentOf from "../../Function/TestingArgumentOf.js";

/** Builds the `$setDefaultRunProfiles` notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$setDefaultRunProfiles",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw = TestingArgumentOf(Payload, 0, "profiles");

			const Profiles =
				Raw && typeof Raw === "object" && !Array.isArray(Raw)
					? Raw
					: Payload &&
						  typeof Payload === "object" &&
						  !Array.isArray(Payload)
						? Payload
						: {};

			const Testing = ProxyOf(State, "ExtHostTesting");

			Testing.$setDefaultRunProfiles(Profiles);

			return undefined;
		},

		Shape: "ExtHostTesting",
	};
};
