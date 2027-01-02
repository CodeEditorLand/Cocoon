/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugStopDebugAdapterSessionRoute.ts: DebugStopDebugAdapterSessionRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugStopDebugAdapterSessionRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugHandleOf from "../../../../../../Debug/Function/DebugHandleOf.js";

/** Builds the `ExtHostDebug$stopDASession` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$stopDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = DebugHandleOf(
				Array.isArray(Payload)
					? Payload[0]
					: (Payload?.debugAdapterHandle ??
							Payload?.handle ??
							Payload),

				"ExtHostDebug$stopDASession",
			);

			return ProxyOf(State, "ExtHostDebugService").$stopDASession(Handle);
		},

		Shape: "ExtHostDebugService",
	};
};
