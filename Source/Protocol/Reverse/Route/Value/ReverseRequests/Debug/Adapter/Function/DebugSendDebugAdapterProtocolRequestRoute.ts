/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugSendDebugAdapterProtocolRequestRoute.ts: DebugSendDebugAdapterProtocolRequestRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Adapter/Function/DebugSendDebugAdapterProtocolRequestRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugAdapterMessageOf from "../../../../../../Debug/Function/DebugAdapterMessageOf.js";

/** Builds the `ExtHostDebug$sendDAPRequest` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$sendDAMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, Message } = DebugAdapterMessageOf(
				Payload,

				"ExtHostDebug$sendDAPRequest",
			);

			await ProxyOf(State, "ExtHostDebugService").$sendDAMessage(
				Handle,

				Message,
			);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	};
};
