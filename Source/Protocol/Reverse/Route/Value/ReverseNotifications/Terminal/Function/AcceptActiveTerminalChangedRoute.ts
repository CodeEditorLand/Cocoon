/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptActiveTerminalChangedRoute.ts: AcceptActiveTerminalChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptActiveTerminalChangedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TerminalIDOf from "../../../../../Terminal/Arguments/Function/TerminalIDOf.js";
import TerminalRecordOf from "../../../../../Terminal/Arguments/Function/TerminalRecordOf.js";

/** Builds the `$acceptActiveTerminalChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptActiveTerminalChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const Raw =
				typeof Record === "object" && Record !== null
					? (Record.id ?? Record.terminalId ?? null)
					: Record;

			const ID =
				Raw === null || Raw === undefined
					? null
					: TerminalIDOf(Payload, "$acceptActiveTerminalChanged");

			await ProxyOf(
				State,

				"ExtHostTerminalService",
			).$acceptActiveTerminalChanged(ID);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	};
};
