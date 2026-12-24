/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingDisposeFollowupsRoute.ts: TestingDisposeFollowupsRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingDisposeFollowupsRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `$disposeTestFollowups` notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$disposeTestFollowups",

		Run: async (Payload: any, State: ReverseState) => {
			let Ids: any[] = [];

			if (Array.isArray(Payload)) {
				if (Payload.length === 1 && Array.isArray(Payload[0])) {
					Ids = Payload[0];
				} else {
					Ids = Payload.filter(
						(Each: any) => typeof Each === "number",
					);
				}
			} else if (Array.isArray(Payload?.ids)) {
				Ids = Payload.ids;
			}

			const Testing = ProxyOf(State, "ExtHostTesting");

			Testing.$disposeTestFollowups(Ids);

			return undefined;
		},

		Shape: "ExtHostTesting",
	};
};
