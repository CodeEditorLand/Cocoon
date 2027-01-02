/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugStartDebugAdapterSessionRoute.ts: DebugStartDebugAdapterSessionRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugStartDebugAdapterSessionRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugHandleOf from "../../../../../../Debug/Function/DebugHandleOf.js";
import DebugSessionDTOOf from "../../../../../../Debug/Function/DebugSessionDTOOf.js";

/** Builds the `ExtHostDebug$startDASession` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$startDASession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$startDASession";

			let HandleRaw: any;

			let SessionRaw: any;

			if (Array.isArray(Payload)) {
				HandleRaw = Payload[0];

				SessionRaw = Payload[1];
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.debugAdapterHandle ?? Payload.handle;

				SessionRaw = Payload.sessionDto ?? Payload.session;
			}

			const Handle = DebugHandleOf(HandleRaw, Method);

			const Session = DebugSessionDTOOf(SessionRaw, Method);

			return ProxyOf(State, "ExtHostDebugService").$startDASession(
				Handle,

				Session,
			);
		},

		Shape: "ExtHostDebugService",
	};
};
