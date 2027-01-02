/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidChangeValueRoute.ts: QuickInputOnDidChangeValueRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidChangeValueRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import CallRoute from "../../../../../Core/Dispatch/Function/CallRoute.js";
import SessionIDOf from "../../../../../Core/Identity/Function/SessionIDOf.js";
import QuickInputSessionOf from "../../../../../QuickInput/Function/QuickInputSessionOf.js";
import QuickInputValueOf from "../../../../../QuickInput/Function/QuickInputValueOf.js";

/** Builds the `quickInput.onDidChangeValue` reverse notification route. */

export default (): ReverseRoute => {
	return CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidChangeValue",

		(Payload: any, State: ReverseState) => {
			const SessionID = SessionIDOf(
				Payload,

				"quickInput.onDidChangeValue",
			);

			const Value = QuickInputValueOf(Payload);

			QuickInputSessionOf(State, SessionID).Value = Value;

			return [SessionID, Value];
		},
	);
};
