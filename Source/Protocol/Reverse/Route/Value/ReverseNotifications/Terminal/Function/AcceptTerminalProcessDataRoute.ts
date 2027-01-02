/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalProcessDataRoute.ts: AcceptTerminalProcessDataRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalProcessDataRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TerminalIDOf from "../../../../../Terminal/Arguments/Function/TerminalIDOf.js";

/** Builds the `$acceptTerminalProcessData` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptTerminalProcessData",

		Run: async (Payload: any, State: ReverseState) => {
			const ID = TerminalIDOf(Payload, "$acceptTerminalProcessData");

			const Data = Array.isArray(Payload) ? Payload[1] : Payload?.data;

			await ProxyOf(
				State,

				"ExtHostTerminalService",
			).$acceptTerminalProcessData(
				ID,

				typeof Data === "string" ? Data : String(Data ?? ""),
			);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	};
};
