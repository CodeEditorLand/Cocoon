/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Session/Function/AcceptDebugSessionTerminatedRoute.ts: AcceptDebugSessionTerminatedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Session/Function/AcceptDebugSessionTerminatedRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugSessionDTOOf from "../../../../../../Debug/Function/DebugSessionDTOOf.js";

/** Builds the `ExtHostDebugService$acceptDebugSessionTerminated` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$acceptDebugSessionTerminated",

		Run: async (Payload: any, State: ReverseState) => {
			const Session = DebugSessionDTOOf(
				Payload,

				"ExtHostDebugService$acceptDebugSessionTerminated",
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
