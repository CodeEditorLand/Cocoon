/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalShellExecutionEndRoute.ts: AcceptTerminalShellExecutionEndRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Terminal/Function/AcceptTerminalShellExecutionEndRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TerminalIDOf from "../../../../../Terminal/Arguments/Function/TerminalIDOf.js";
import TerminalRecordOf from "../../../../../Terminal/Arguments/Function/TerminalRecordOf.js";

/** Builds the `$acceptTerminalShellExecutionEnd` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$shellExecutionEnd",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = TerminalRecordOf(Payload);

			const ID = TerminalIDOf(
				Payload,

				"$acceptTerminalShellExecutionEnd",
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

			const ExitCode =
				typeof Record?.exitCode === "number" &&
				Number.isFinite(Record.exitCode)
					? Record.exitCode
					: undefined;

			await ProxyOf(
				State,

				"ExtHostTerminalShellIntegration",
			).$shellExecutionEnd(
				ID,

				CommandLine,

				Confidence,

				IsTrusted,

				ExitCode,
			);

			return undefined;
		},

		Shape: "ExtHostTerminalShellIntegration",
	};
};
