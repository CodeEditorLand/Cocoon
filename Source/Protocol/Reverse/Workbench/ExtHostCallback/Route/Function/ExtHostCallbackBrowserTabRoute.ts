/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackBrowserTabRoute.ts: ExtHostCallbackBrowserTabRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Route/Function/ExtHostCallbackBrowserTabRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds one `ExtHostBrowsers.$onDid*` notification route. */

export default (
	Method: string,

	Read: (Payload: any) => any,
): ReverseRoute => {

	return {
		Kind: "Notification",

		Proxy: Method,

		Run: async (Payload: any, State: ReverseState) => {
			await ProxyOf(State, "ExtHostBrowsers")[Method](Read(Payload));

			return undefined;
		},

		Shape: "ExtHostBrowsers",
	};
};
