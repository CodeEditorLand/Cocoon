/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidTriggerButtonRoute.ts: QuickInputOnDidTriggerButtonRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/QuickInput/Function/QuickInputOnDidTriggerButtonRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import CallRoute from "../../../../../Core/Dispatch/Function/CallRoute.js";
import SessionIDOf from "../../../../../Core/Identity/Function/SessionIDOf.js";
import QuickInputCheckedOf from "../../../../../QuickInput/Function/QuickInputCheckedOf.js";
import QuickInputHandleOf from "../../../../../QuickInput/Function/QuickInputHandleOf.js";

/** Builds the `quickInput.onDidTriggerButton` reverse notification route. */

export default (): ReverseRoute => {
	return CallRoute(
		"Notification",

		"ExtHostQuickOpen",

		"$onDidTriggerButton",

		(Payload: any) => [
			SessionIDOf(Payload, "quickInput.onDidTriggerButton"),

			QuickInputHandleOf(Payload, "quickInput.onDidTriggerButton"),

			QuickInputCheckedOf(Payload),
		],
	);
};
