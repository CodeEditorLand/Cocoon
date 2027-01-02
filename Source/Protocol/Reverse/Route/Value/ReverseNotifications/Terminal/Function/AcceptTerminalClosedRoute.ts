/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalClosedRoute.ts: AcceptTerminalClosedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalClosedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TerminalIDOf from "../../../../../Terminal/Arguments/Function/TerminalIDOf.js";
import TerminalRecordOf from "../../../../../Terminal/Arguments/Function/TerminalRecordOf.js";
import NoteTerminalClosed from "../../../../../Terminal/State/Function/NoteTerminalClosed.js";

/** Builds the `$acceptTerminalClosed` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptTerminalClosed",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const ID = TerminalIDOf(Payload, "$acceptTerminalClosed");

			const ExitCode =
				Record &&
				typeof Record === "object" &&
				typeof Record.exitCode === "number"
					? Record.exitCode
					: undefined;

			const ExitReason =
				Record &&
				typeof Record === "object" &&
				typeof Record.exitReason === "number"
					? Record.exitReason
					: undefined;

			await ProxyOf(
				State,

				"ExtHostTerminalService",
			).$acceptTerminalClosed(ID, ExitCode, ExitReason);

			NoteTerminalClosed(State, ID);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	};
};
