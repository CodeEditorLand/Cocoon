/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalShellIntegrationActivatedRoute.ts: AcceptTerminalShellIntegrationActivatedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalShellIntegrationActivatedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TerminalIDOf from "../../../../../Terminal/Arguments/Function/TerminalIDOf.js";

/** Builds the `$acceptTerminalShellIntegrationActivated` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$shellIntegrationChange",

		Run: async (Payload: any, State: ReverseState) => {
			const ID = TerminalIDOf(
				Payload,

				"$acceptTerminalShellIntegrationActivated",
			);

			await ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			).$shellIntegrationChange(ID, false);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	};
};
