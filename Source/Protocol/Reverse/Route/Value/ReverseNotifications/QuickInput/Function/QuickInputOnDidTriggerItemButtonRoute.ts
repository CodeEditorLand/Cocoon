/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidTriggerItemButtonRoute.ts: QuickInputOnDidTriggerItemButtonRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidTriggerItemButtonRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import CallRoute from "../../../../../Core/Dispatch/Function/CallRoute.js";
import SessionIDOf from "../../../../../Core/Identity/Function/SessionIDOf.js";
import QuickInputCheckedOf from "../../../../../QuickInput/Function/QuickInputCheckedOf.js";
import QuickInputHandleOf from "../../../../../QuickInput/Function/QuickInputHandleOf.js";
import QuickInputItemHandleOf from "../../../../../QuickInput/Function/QuickInputItemHandleOf.js";

/** Builds the `quickInput.onDidTriggerItemButton` reverse notification route. */

export default (): ReverseRoute => {
	return CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidTriggerItemButton",

		(Payload: any) => [
			SessionIDOf(Payload, "quickInput.onDidTriggerItemButton"),

			QuickInputItemHandleOf(
				Payload,

				"quickInput.onDidTriggerItemButton",
			),

			QuickInputHandleOf(Payload, "quickInput.onDidTriggerItemButton"),

			QuickInputCheckedOf(Payload),
		],
	);
};
