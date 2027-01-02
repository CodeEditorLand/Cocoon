/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Workspace/Lifecycle/Function/ExtensionHostCloseRoute.ts: ExtensionHostCloseRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Workspace/Lifecycle/Function/ExtensionHostCloseRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import RequestExtensionHostTermination from "../../../../../../Workspace/Lifecycle/Function/RequestExtensionHostTermination.js";

/** Builds the `extensionHost.close` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$drainExtensionLocks",

		Run: (Payload: any, State: ReverseState) =>
			RequestExtensionHostTermination(
				State,

				"extensionHost.close",

				Payload,
			),

		Shape: "ExtHostExtensionService",
	};
};
