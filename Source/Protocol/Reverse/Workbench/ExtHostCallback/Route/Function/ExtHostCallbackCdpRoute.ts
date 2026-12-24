/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackCdpRoute.ts: ExtHostCallbackCdpRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackCdpRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackTextOf from "../../Helper/Function/ExtHostCallbackTextOf.js";

/** Builds one `ExtHostBrowsers.$onCDP*` notification route. */

export default (Method: string): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: Method,

		Run: async (Payload: any, State: ReverseState) => {
			const SessionId = ExtHostCallbackTextOf(
				ExtHostCallbackArgumentOf(Payload, 0, "sessionId"),
			);

			const Browsers = ProxyOf(State, "ExtHostBrowsers");

			if (Method === "$onCDPSessionMessage") {
				const Message = ExtHostCallbackArgumentOf(
					Payload,

					1,

					"message",
				);

				Browsers.$onCDPSessionMessage(SessionId, Message);
			} else {
				Browsers.$onCDPSessionClosed(SessionId);
			}

			return undefined;
		},

		Shape: "ExtHostBrowsers",
	};
};
