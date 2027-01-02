/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugServiceStopDebugAdapterSessionRoute.ts: DebugServiceStopDebugAdapterSessionRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugServiceStopDebugAdapterSessionRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugStopHandleOf from "../../../../../../Debug/Function/DebugStopHandleOf.js";

/** Builds the `ExtHostDebugService$stopDASession` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$stopDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = DebugStopHandleOf(
				Payload,

				"ExtHostDebugService$stopDASession",
			);

			return ProxyOf(State, "ExtHostDebugService").$stopDASession(Handle);
		},

		Shape: "ExtHostDebugService",
	};
};
