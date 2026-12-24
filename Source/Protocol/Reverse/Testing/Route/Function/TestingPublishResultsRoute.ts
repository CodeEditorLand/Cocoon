/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingPublishResultsRoute.ts: TestingPublishResultsRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingPublishResultsRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `$publishTestResults` notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$publishTestResults",

		Run: async (Payload: any, State: ReverseState) => {
			let Results: any[] = [];

			if (Array.isArray(Payload)) {
				Results = Payload;
			} else if (Array.isArray(Payload?.results)) {
				Results = Payload.results;
			} else if (Array.isArray(Payload?.value)) {
				Results = Payload.value;
			} else if (Payload && typeof Payload === "object") {
				Results = [Payload];
			}

			const Testing = ProxyOf(State, "ExtHostTesting");

			Testing.$publishTestResults(Results);

			return undefined;
		},

		Shape: "ExtHostTesting",
	};
};
