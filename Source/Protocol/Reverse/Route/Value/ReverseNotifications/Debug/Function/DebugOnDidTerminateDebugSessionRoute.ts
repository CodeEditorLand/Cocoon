/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Function/DebugOnDidTerminateDebugSessionRoute.ts: DebugOnDidTerminateDebugSessionRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Function/DebugOnDidTerminateDebugSessionRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugSessionDTOOf from "../../../../../Debug/Function/DebugSessionDTOOf.js";

/** Builds the `ExtHostDebug$onDidTerminateDebugSession` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionTerminated",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDTOOf(
				Payload,

				"ExtHostDebug$onDidTerminateDebugSession",
			);

			await ProxyOf(
				State,

				"ExtHostDebugService",
			).$acceptDebugSessionTerminated(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	};
};
