/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Function/DebugOnDidStartDebugSessionRoute.ts: DebugOnDidStartDebugSessionRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Function/DebugOnDidStartDebugSessionRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugSessionDTOOf from "../../../../../Debug/Function/DebugSessionDTOOf.js";

/** Builds the `ExtHostDebug$onDidStartDebugSession` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptDebugSessionStarted",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDTOOf(
				Payload,

				"ExtHostDebug$onDidStartDebugSession",
			);

			await ProxyOf(
				State,

				"ExtHostDebugService",
			).$acceptDebugSessionStarted(Session);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	};
};
