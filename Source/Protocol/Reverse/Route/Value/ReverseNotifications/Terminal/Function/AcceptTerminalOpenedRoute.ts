/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalOpenedRoute.ts: AcceptTerminalOpenedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalOpenedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TerminalOpenedOf from "../../../../../Terminal/Arguments/Function/TerminalOpenedOf.js";
import NoteTerminalOpened from "../../../../../Terminal/State/Function/NoteTerminalOpened.js";

/** Builds the `$acceptTerminalOpened` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptTerminalOpened",

		Run: async (Payload: any, State: ReverseState) => {
			const { ID, ExtHostTerminalID, Name, LaunchConfig, PID } =
				TerminalOpenedOf(Payload, "$acceptTerminalOpened");

			const Terminal = ProxyOf(State, "ExtHostTerminalService");

			await Terminal.$acceptTerminalOpened(
				ID,

				ExtHostTerminalID,

				Name,

				LaunchConfig,
			);

			NoteTerminalOpened(State, ID);

			if (
				(typeof PID === "number" && Number.isFinite(PID)) ||
				(typeof PID === "string" && PID.length > 0)
			) {
				await Terminal.$acceptTerminalProcessId(ID, PID);
			}

			return undefined;
		},

		Shape: "ExtHostTerminalService",
	};
};
