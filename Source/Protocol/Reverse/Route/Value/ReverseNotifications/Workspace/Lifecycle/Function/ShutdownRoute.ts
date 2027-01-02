/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Workspace/Lifecycle/Function/ShutdownRoute.ts: ShutdownRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Workspace/Lifecycle/Function/ShutdownRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import RequestExtensionHostTermination from "../../../../../../Workspace/Lifecycle/Function/RequestExtensionHostTermination.js";

/** Builds the `$shutdown` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$drainExtensionLocks",

		Run: (Payload: any, State: ReverseState) =>
			RequestExtensionHostTermination(State, "$shutdown", Payload),

		Shape: "ExtHostExtensionService",
	};
};
