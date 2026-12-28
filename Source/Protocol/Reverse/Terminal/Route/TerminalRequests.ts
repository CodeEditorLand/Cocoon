/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Route/TerminalRequests.ts: TerminalRequests.
 *
 * @module Protocol/Reverse/Terminal/Route/TerminalRequests
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import TerminalAliasOf from "../Arguments/Function/TerminalAliasOf.js";

import TerminalArgumentOf from "../Arguments/Function/TerminalArgumentOf.js";

import TerminalStringOf from "../Arguments/Function/TerminalStringOf.js";

import RequireLiveTerminal from "../State/Function/RequireLiveTerminal.js";

/** Builds the terminal reverse request routes (canonical and aliases). */

export default (): Record<string, ReverseRoute> => {

	const Routes: Record<string, ReverseRoute> = {};

	const Add = (
		Method: string,

		Proxy: string,

		Build: (Payload: any, State: ReverseState) => unknown[],
	): void => {
		const Route = CallRoute(
			"Request",

			"ExtHostTerminalService",

			Proxy,

			Build,
		);

		Routes[Method] = Route;

		Routes[TerminalAliasOf("ExtHostTerminalService", Method)] = Route;
	};

	Add(
		"$acceptProcessRequestLatency",

		"$acceptProcessRequestLatency",

		(Payload: any, State: ReverseState) => {
			return [
				RequireLiveTerminal(
					State,

					Payload,

					"$acceptProcessRequestLatency",
				),
			];
		},
	);

	Add(
		"$startExtensionTerminal",

		"$startExtensionTerminal",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(
				State,

				Payload,

				"$startExtensionTerminal",
			);

			const RawDimensions = TerminalArgumentOf(
				Payload,

				1,

				"initialDimensions",

				"dimensions",
			);

			let InitialDimensions: any;

			if (RawDimensions && typeof RawDimensions === "object") {
				const Columns = Number(
					RawDimensions.columns ?? RawDimensions.cols,
				);

				const Rows = Number(RawDimensions.rows);

				if (
					Number.isFinite(Columns) &&
					Number.isFinite(Rows) &&
					Columns > 0 &&
					Rows > 0
				) {
					InitialDimensions = { columns: Columns, rows: Rows };
				}
			}

			return [ID, InitialDimensions];
		},
	);

	Add(
		"$provideLinks",

		"$provideLinks",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(State, Payload, "$provideLinks");

			const LineRaw = TerminalArgumentOf(Payload, 1, "line");

			return [ID, typeof LineRaw === "string" ? LineRaw : ""];
		},
	);

	Add(
		"$provideTerminalCompletions",

		"$provideTerminalCompletions",

		(Payload: any) => {
			return [
				TerminalStringOf(
					TerminalArgumentOf(Payload, 0, "id", "providerId"),

					"$provideTerminalCompletions",

					"ProviderID",
				),
				TerminalArgumentOf(Payload, 1, "options") ?? {},
				CancellationTokenStub,
			];
		},
	);

	Add(
		"$provideTerminalQuickFixes",

		"$provideTerminalQuickFixes",

		(Payload: any) => {
			return [
				TerminalStringOf(
					TerminalArgumentOf(Payload, 0, "id", "providerId"),

					"$provideTerminalQuickFixes",

					"ProviderID",
				),
				TerminalArgumentOf(Payload, 1, "matchResult") ?? {},
				CancellationTokenStub,
			];
		},
	);

	Add(
		"$createContributedProfileTerminal",

		"$createContributedProfileTerminal",

		(Payload: any) => {
			return [
				TerminalStringOf(
					TerminalArgumentOf(Payload, 0, "id", "providerId"),

					"$createContributedProfileTerminal",

					"ProviderID",
				),
				TerminalArgumentOf(Payload, 1, "options") ?? {},
			];
		},
	);

	return Routes;
};
