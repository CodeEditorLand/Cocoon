/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugServiceProvideDebugAdapterRoute.ts: DebugServiceProvideDebugAdapterRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugServiceProvideDebugAdapterRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugSessionArgumentsOf from "../../../../../../Debug/Function/DebugSessionArgumentsOf.js";

/** Builds the `ExtHostDebugService$provideDebugAdapter` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideDebugAdapter",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Session } = DebugSessionArgumentsOf(
				Payload,

				"ExtHostDebugService$provideDebugAdapter",
			);

			return ProxyOf(State, "ExtHostDebugService").$provideDebugAdapter(
				Handle,

				Session,
			);
		},

		Shape: "ExtHostDebugService",
	};
};
