/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugCreateDebugAdapterDescriptorRoute.ts: DebugCreateDebugAdapterDescriptorRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugCreateDebugAdapterDescriptorRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugHandleOf from "../../../../../../Debug/Function/DebugHandleOf.js";
import DebugSessionDTOOf from "../../../../../../Debug/Function/DebugSessionDTOOf.js";

/** Builds the `ExtHostDebug$createDebugAdapterDescriptor` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideDebugAdapter",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostDebug$createDebugAdapterDescriptor";

			let HandleRaw: any;

			let SessionRaw: any;

			if (Array.isArray(Payload)) {
				if (Payload.length >= 2) {
					HandleRaw = Payload[0];

					SessionRaw = Payload[1];
				}
			} else if (Payload && typeof Payload === "object") {
				HandleRaw = Payload.adapterFactoryHandle ?? Payload.handle;

				SessionRaw = Payload.sessionDto ?? Payload.session;
			}

			const Handle = DebugHandleOf(HandleRaw, Method);

			const Session = DebugSessionDTOOf(SessionRaw, Method);

			return ProxyOf(State, "ExtHostDebugService").$provideDebugAdapter(
				Handle,

				Session,
			);
		},

		Shape: "ExtHostDebugService",
	};
};
