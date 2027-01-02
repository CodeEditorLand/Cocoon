/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnItemSelectedRoute.ts: QuickInputOnItemSelectedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnItemSelectedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import CallRoute from "../../../../../Core/Dispatch/Function/CallRoute.js";
import QuickInputHandleOf from "../../../../../QuickInput/Function/QuickInputHandleOf.js";

/** Builds the `quickInput.onItemSelected` reverse notification route. */

export default (): ReverseRoute => {
	return CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onItemSelected",

		(Payload: any) => [
			QuickInputHandleOf(Payload, "quickInput.onItemSelected"),
		],
	);
};
