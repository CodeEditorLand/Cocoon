/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalShellExecutionStartRoute.ts: AcceptTerminalShellExecutionStartRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalShellExecutionStartRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TerminalIDOf from "../../../../../Terminal/Arguments/Function/TerminalIDOf.js";
import TerminalRecordOf from "../../../../../Terminal/Arguments/Function/TerminalRecordOf.js";

/** Builds the `$acceptTerminalShellExecutionStart` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$shellExecutionStart",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const ID = TerminalIDOf(
				Payload,

				"$acceptTerminalShellExecutionStart",
			);

			const CommandLine =
				typeof Record?.commandLine === "string"
					? Record.commandLine
					: typeof Record?.command === "string"
						? Record.command
						: "";

			const Confidence =
				typeof Record?.confidence === "number" &&
				Number.isFinite(Record.confidence)
					? Record.confidence
					: 0;

			const IsTrusted = Record?.isTrusted === true;

			const CWD =
				typeof Record?.cwd === "string" ? Record.cwd : undefined;

			await ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			).$shellExecutionStart(
				ID,

				false,

				CommandLine,

				Confidence,

				IsTrusted,

				CWD,
			);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	};
};
