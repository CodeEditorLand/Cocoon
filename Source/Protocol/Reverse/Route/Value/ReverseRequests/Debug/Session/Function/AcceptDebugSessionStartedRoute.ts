/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Session/Function/AcceptDebugSessionStartedRoute.ts: AcceptDebugSessionStartedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Session/Function/AcceptDebugSessionStartedRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugSessionDTOOf from "../../../../../../Debug/Function/DebugSessionDTOOf.js";

/** Builds the `ExtHostDebugService$acceptDebugSessionStarted` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$acceptDebugSessionStarted",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDTOOf(
				Payload,

				"ExtHostDebugService$acceptDebugSessionStarted",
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
