/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/TerminalAliasNotification.ts: TerminalAliasNotification.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/TerminalAliasNotification
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ReverseNotifications from "../../../Route/Value/ReverseNotifications.js";

/**
 * Builds an alias route that delegates to an already-registered canonical
 * route at dispatch time (the canonical table is not initialized yet while
 * `TerminalNotifications()` builds the table).
 */

export default (
	Canonical: string,

	Proxy: string,
): ReverseRoute => {

	return {
		Kind: "Notification",

		Proxy,

		Run: (Payload: any, State: ReverseState) =>
			ReverseNotifications[Canonical]!.Run(Payload, State),

		Shape: "ExtHostTerminalService",
	};
};
