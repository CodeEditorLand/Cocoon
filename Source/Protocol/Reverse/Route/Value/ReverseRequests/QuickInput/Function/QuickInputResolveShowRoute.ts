/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/QuickInput/Function/QuickInputResolveShowRoute.ts: QuickInputResolveShowRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/QuickInput/Function/QuickInputResolveShowRoute
 */

import { ResolveQuickInputShow } from "../../../../../../Relay.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import SessionIDOf from "../../../../../Core/Identity/Function/SessionIDOf.js";
import QuickInputSessionOf from "../../../../../QuickInput/Function/QuickInputSessionOf.js";

/** Builds the `quickInput.resolveShow` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$resolveShow",

		Run: async (Payload: any, State: ReverseState) => {
			const Instance = SessionIDOf(Payload, "quickInput.resolveShow");

			const Resolved = ResolveQuickInputShow(
				Instance,

				(Object.prototype.hasOwnProperty.call(
					Payload ?? {},

					"result",
				)
					? Payload.result
					: (Payload?.value ?? null)) ?? null,
			);

			if (Resolved) {
				State.QuickInput.ResolvedShows += 1;

				const Session = QuickInputSessionOf(State, Instance);

				Session.Visible = false;

				Session.Hidden = true;
			}

			return { resolved: Resolved };
		},

		Shape: "ExtHostQuickOpen",
	};
};
