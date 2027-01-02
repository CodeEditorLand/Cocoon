/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidChangeSelectionRoute.ts: QuickInputOnDidChangeSelectionRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidChangeSelectionRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import CallRoute from "../../../../../Core/Dispatch/Function/CallRoute.js";
import SessionIDOf from "../../../../../Core/Identity/Function/SessionIDOf.js";
import QuickInputHandlesOf from "../../../../../QuickInput/Function/QuickInputHandlesOf.js";
import QuickInputSessionOf from "../../../../../QuickInput/Function/QuickInputSessionOf.js";

/** Builds the `quickInput.onDidChangeSelection` reverse notification route. */

export default (): ReverseRoute => {
	return CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeSelection",

		(Payload: any, State: ReverseState) => {
			const SessionID = SessionIDOf(
				Payload,

				"quickInput.onDidChangeSelection",
			);

			const Handles = QuickInputHandlesOf(Payload);

			QuickInputSessionOf(State, SessionID).SelectedHandles = Handles;

			return [SessionID, Handles];
		},
	);
};
