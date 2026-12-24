/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingAcceptDiffRoute.ts: TestingAcceptDiffRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingAcceptDiffRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `$acceptDiff` notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptDiff",

		Run: async (Payload: any, State: ReverseState) => {
			const Raw =
				Array.isArray(Payload) &&
				Payload.length === 1 &&
				Array.isArray(Payload[0])
					? Payload[0]
					: (Payload?.diff ?? Payload?.value ?? Payload);

			const Diff = Array.isArray(Raw) ? Raw : [];

			const Testing = ProxyOf(State, "ExtHostTesting");

			Testing.$acceptDiff(Diff);

			return undefined;
		},

		Shape: "ExtHostTesting",
	};
};
