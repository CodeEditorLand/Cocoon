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
			const Method = "$acceptProcessRequestLatency";

			const Id = RequireLiveTerminal(State, Payload, Method);

			return [Id];
		},
	);

	Add(
		"$startExtensionTerminal",

		"$startExtensionTerminal",

		(Payload: any, State: ReverseState) => {
			const Method = "$startExtensionTerminal";

			const Id = RequireLiveTerminal(State, Payload, Method);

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

			return [Id, InitialDimensions];
		},
	);

	Add(
		"$provideLinks",

		"$provideLinks",

		(Payload: any, State: ReverseState) => {
			const Method = "$provideLinks";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const LineRaw = TerminalArgumentOf(Payload, 1, "line");

			const Line = typeof LineRaw === "string" ? LineRaw : "";

			return [Id, Line];
		},
	);

	Add(
		"$provideTerminalCompletions",

		"$provideTerminalCompletions",

		(Payload: any) => {
			const Method = "$provideTerminalCompletions";

			const Id = TerminalStringOf(
				TerminalArgumentOf(Payload, 0, "id", "providerId"),

				Method,

				"ProviderId",
			);

			const Options = TerminalArgumentOf(Payload, 1, "options") ?? {};

			return [Id, Options, CancellationTokenStub];
		},
	);

	Add(
		"$provideTerminalQuickFixes",

		"$provideTerminalQuickFixes",

		(Payload: any) => {
			const Method = "$provideTerminalQuickFixes";

			const Id = TerminalStringOf(
				TerminalArgumentOf(Payload, 0, "id", "providerId"),

				Method,

				"ProviderId",
			);

			const MatchResult =
				TerminalArgumentOf(Payload, 1, "matchResult") ?? {};

			return [Id, MatchResult, CancellationTokenStub];
		},
	);

	Add(
		"$createContributedProfileTerminal",

		"$createContributedProfileTerminal",

		(Payload: any) => {
			const Method = "$createContributedProfileTerminal";

			const Id = TerminalStringOf(
				TerminalArgumentOf(Payload, 0, "id", "providerId"),

				Method,

				"ProviderId",
			);

			const Options = TerminalArgumentOf(Payload, 1, "options") ?? {};

			return [Id, Options];
		},
	);

	return Routes;
};
