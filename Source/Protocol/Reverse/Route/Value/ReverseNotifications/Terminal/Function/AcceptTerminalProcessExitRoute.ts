/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalProcessExitRoute.ts: AcceptTerminalProcessExitRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalProcessExitRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TerminalIDOf from "../../../../../Terminal/Arguments/Function/TerminalIDOf.js";
import NoteTerminalClosed from "../../../../../Terminal/State/Function/NoteTerminalClosed.js";

/** Builds the `$acceptTerminalProcessExit` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptTerminalClosed",

		Run: async (Payload: any, State: ReverseState) => {
			const ID = TerminalIDOf(
				Payload,

				"$acceptTerminalProcessExit",
			);

			await ProxyOf(
				State,

				"ExtHostTerminalService",
			).$acceptTerminalClosed(
				ID,

				undefined,

				undefined,
			);

			NoteTerminalClosed(State, ID);

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	};
};
