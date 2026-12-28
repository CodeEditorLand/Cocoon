/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackCDPRoute.ts: ExtHostCallbackCDPRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackCDPRoute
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
			const SessionID = ExtHostCallbackTextOf(
				ExtHostCallbackArgumentOf(Payload, 0, "sessionId"),
			);

			const Browsers = ProxyOf(State, "ExtHostBrowsers");

			if (Method === "$onCDPSessionMessage") {
				Browsers.$onCDPSessionMessage(
					SessionID,

					ExtHostCallbackArgumentOf(
						Payload,

						1,

						"message",
					),
				);
			} else {
				Browsers.$onCDPSessionClosed(SessionID);
			}

			return undefined;
		},

		Shape: "ExtHostBrowsers",
	};
};
