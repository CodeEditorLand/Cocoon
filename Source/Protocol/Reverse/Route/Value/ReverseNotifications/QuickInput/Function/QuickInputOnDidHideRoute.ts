/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidHideRoute.ts: QuickInputOnDidHideRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidHideRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import CallRoute from "../../../../../Core/Dispatch/Function/CallRoute.js";
import SessionIDOf from "../../../../../Core/Identity/Function/SessionIDOf.js";
import QuickInputSessionOf from "../../../../../QuickInput/Function/QuickInputSessionOf.js";

/** Builds the `quickInput.onDidHide` reverse notification route. */

export default (): ReverseRoute => {
	return CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidHide",

		(Payload: any, State: ReverseState) => {
			const SessionID = SessionIDOf(Payload, "quickInput.onDidHide");

			QuickInputSessionOf(State, SessionID).Hidden = true;

			QuickInputSessionOf(State, SessionID).Visible = false;

			return [SessionID];
		},
	);
};
