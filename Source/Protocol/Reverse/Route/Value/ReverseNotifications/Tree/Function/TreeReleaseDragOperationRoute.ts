/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Tree/Function/TreeReleaseDragOperationRoute.ts: TreeReleaseDragOperationRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Tree/Function/TreeReleaseDragOperationRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import CallRoute from "../../../../../Core/Dispatch/Function/CallRoute.js";
import OperationUUIDOf from "../../../../../Core/Identity/Function/OperationUUIDOf.js";

/** Builds the `tree.releaseDragOperation` reverse notification route. */

export default (): ReverseRoute => {
	return CallRoute(
		"Notification",

		"ExtHostTreeViews",

		"$releaseDragOperation",

		(Payload: any) => [
			OperationUUIDOf(Payload, "tree.releaseDragOperation"),
		],
	);
};
