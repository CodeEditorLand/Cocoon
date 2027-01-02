/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Progress/Function/ProgressCancelRoute.ts: ProgressCancelRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Progress/Function/ProgressCancelRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import CallRoute from "../../../../../Core/Dispatch/Function/CallRoute.js";
import ProgressHandleOf from "../../../../../Core/Identity/Function/ProgressHandleOf.js";

/** Builds the `progress.cancel` reverse notification route. */

export default (): ReverseRoute => {
	return CallRoute(
		"Notification",

		"ExtHostProgress",

		"$acceptProgressCanceled",

		(Payload: any) => [ProgressHandleOf(Payload, "progress.cancel")],
	);
};
