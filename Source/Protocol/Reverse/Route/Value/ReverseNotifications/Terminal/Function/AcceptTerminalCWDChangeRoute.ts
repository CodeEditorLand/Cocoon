/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalCWDChangeRoute.ts: AcceptTerminalCWDChangeRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalCWDChangeRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TerminalIDOf from "../../../../../Terminal/Arguments/Function/TerminalIDOf.js";
import TerminalRecordOf from "../../../../../Terminal/Arguments/Function/TerminalRecordOf.js";

/** Builds the `$acceptTerminalCwdChange` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$cwdChange",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const ID = TerminalIDOf(
				Payload,

				"$acceptTerminalCwdChange",
			);

			const CWD = typeof Record?.cwd === "string" ? Record.cwd : "";

			await ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			).$cwdChange(ID, CWD);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	};
};
