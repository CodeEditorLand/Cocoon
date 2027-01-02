/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugServiceStartDebugAdapterSessionRoute.ts: DebugServiceStartDebugAdapterSessionRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugServiceStartDebugAdapterSessionRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugSessionArgumentsOf from "../../../../../../Debug/Function/DebugSessionArgumentsOf.js";

/** Builds the `ExtHostDebugService$startDASession` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$startDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Session } = DebugSessionArgumentsOf(
				Payload,

				"ExtHostDebugService$startDASession",
			);

			return ProxyOf(State, "ExtHostDebugService").$startDASession(
				Handle,

				Session,
			);
		},

		Shape: "ExtHostDebugService",
	};
};
