/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Route/TerminalNotifications.ts: TerminalNotifications.
 *
 * @module Protocol/Reverse/Terminal/Route/TerminalNotifications
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import DefaultProfilesOf from "../Arguments/Function/DefaultProfilesOf.js";

import ShellTypeOf from "../Arguments/Function/ShellTypeOf.js";

import TerminalAliasNotification from "../Arguments/Function/TerminalAliasNotification.js";

import TerminalAliasOf from "../Arguments/Function/TerminalAliasOf.js";

import TerminalArgumentOf from "../Arguments/Function/TerminalArgumentOf.js";

import TerminalIDOf from "../Arguments/Function/TerminalIDOf.js";

import TerminalNumberOf from "../Arguments/Function/TerminalNumberOf.js";

import TerminalStringOf from "../Arguments/Function/TerminalStringOf.js";

import NoteTerminalPhase from "../State/Function/NoteTerminalPhase.js";

import RequireLiveTerminal from "../State/Function/RequireLiveTerminal.js";

import TerminalMirrorOf from "../State/Function/TerminalMirrorOf.js";

/** Builds the terminal reverse notification routes (canonical and aliases). */

export default (): Record<string, ReverseRoute> => {

	const Routes: Record<string, ReverseRoute> = {};

	const Add = (
		Shape: string,

		Method: string,

		Proxy: string,

		Build: (Payload: any, State: ReverseState) => unknown[],
	): void => {
		const Route = CallRoute("Notification", Shape, Proxy, Build);

		Routes[Method] = Route;

		Routes[TerminalAliasOf(Shape, Method)] = Route;
	};

	const AddTerminal = (
		Method: string,

		Proxy: string,

		Build: (Payload: any, State: ReverseState) => unknown[],
	): void => Add("ExtHostTerminalService", Method, Proxy, Build);

	const AddShell = (
		Method: string,

		Proxy: string,

		Build: (Payload: any, State: ReverseState) => unknown[],
	): void => Add("ExtHostTerminalShellIntegration", Method, Proxy, Build);

	AddTerminal(
		"$acceptProcessInput",

		"$acceptProcessInput",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessInput";

			const ID = RequireLiveTerminal(State, Payload, Method);

			const Text = TerminalStringOf(
				TerminalArgumentOf(Payload, 1, "data", "input"),

				Method,

				"Input",
			);

			NoteTerminalPhase(State, ID, "Input");

			return [ID, Text];
		},
	);

	AddTerminal(
		"$acceptProcessShutdown",

		"$acceptProcessShutdown",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(
				State,

				Payload,

				"$acceptProcessShutdown",
			);

			const Immediate =
				TerminalArgumentOf(
					Payload,

					1,

					"immediate",

					"isImmediate",
				) === true;

			NoteTerminalPhase(State, ID, "Shutdown");

			return [ID, Immediate];
		},
	);

	AddTerminal(
		"$acceptProcessRequestCwd",

		"$acceptProcessRequestCwd",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(
				State,

				Payload,

				"$acceptProcessRequestCwd",
			);

			NoteTerminalPhase(State, ID, "CwdRequest");

			return [ID];
		},
	);

	AddTerminal(
		"$acceptProcessRequestInitialCwd",

		"$acceptProcessRequestInitialCwd",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(
				State,

				Payload,

				"$acceptProcessRequestInitialCwd",
			);

			NoteTerminalPhase(State, ID, "CwdRequest");

			return [ID];
		},
	);

	AddTerminal(
		"$acceptProcessResize",

		"$acceptProcessResize",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessResize";

			const ID = RequireLiveTerminal(State, Payload, Method);

			const Cols = TerminalNumberOf(
				TerminalArgumentOf(
					Payload,

					1,

					"cols",

					"columns",

					"width",
				),

				Method,

				"Cols",
			);

			const Rows = TerminalNumberOf(
				TerminalArgumentOf(Payload, 2, "rows", "height"),

				Method,

				"Rows",
			);

			NoteTerminalPhase(State, ID, "Resize");

			return [ID, Cols, Rows];
		},
	);

	AddTerminal(
		"$acceptProcessAckDataEvent",

		"$acceptProcessAckDataEvent",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessAckDataEvent";

			return [
				RequireLiveTerminal(State, Payload, Method),
				TerminalNumberOf(
					TerminalArgumentOf(Payload, 1, "charCount", "count"),

					Method,

					"CharCount",
				),
			];
		},
	);

	AddTerminal(
		"$acceptTerminalSelection",

		"$acceptTerminalSelection",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(
				State,

				Payload,

				"$acceptTerminalSelection",
			);

			const Raw = TerminalArgumentOf(Payload, 1, "selection");

			const Selection = typeof Raw === "string" ? Raw : undefined;

			NoteTerminalPhase(State, ID, "Selection");

			return [ID, Selection];
		},
	);

	AddTerminal(
		"$acceptDefaultProfile",

		"$acceptDefaultProfile",

		(Payload: any, State: ReverseState) => {
			const { Profile, AutomationProfile } = DefaultProfilesOf(
				Payload,

				"$acceptDefaultProfile",
			);

			const Mirror = TerminalMirrorOf(State);

			Mirror.DefaultProfile = Profile;

			Mirror.AutomationProfile = AutomationProfile;

			return [Profile, AutomationProfile];
		},
	);

	AddTerminal(
		"$acceptTerminalShellType",

		"$acceptTerminalShellType",

		(Payload: any, State: ReverseState) => {
			return [
				RequireLiveTerminal(State, Payload, "$acceptTerminalShellType"),
				ShellTypeOf(
					TerminalArgumentOf(Payload, 1, "shellType", "shell"),
				),
			];
		},
	);

	AddTerminal(
		"$acceptTerminalDimensions",

		"$acceptTerminalDimensions",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalDimensions";

			const ID = RequireLiveTerminal(State, Payload, Method);

			const Cols = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "cols", "columns"),

				Method,

				"Cols",
			);

			const Rows = TerminalNumberOf(
				TerminalArgumentOf(Payload, 2, "rows"),

				Method,

				"Rows",
			);

			NoteTerminalPhase(State, ID, "Resize");

			return [ID, Cols, Rows];
		},
	);

	AddTerminal(
		"$acceptTerminalMaximumDimensions",

		"$acceptTerminalMaximumDimensions",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalMaximumDimensions";

			const ID = RequireLiveTerminal(State, Payload, Method);

			const Cols = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "cols", "columns"),

				Method,

				"Cols",
			);

			const Rows = TerminalNumberOf(
				TerminalArgumentOf(Payload, 2, "rows"),

				Method,

				"Rows",
			);

			NoteTerminalPhase(State, ID, "Resize");

			return [ID, Cols, Rows];
		},
	);

	AddTerminal(
		"$acceptTerminalTitleChange",

		"$acceptTerminalTitleChange",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalTitleChange";

			return [
				RequireLiveTerminal(State, Payload, Method),
				TerminalStringOf(
					TerminalArgumentOf(Payload, 1, "name", "title"),

					Method,

					"Name",
				),
			];
		},
	);

	AddTerminal(
		"$acceptTerminalProcessId",

		"$acceptTerminalProcessId",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalProcessId";

			return [
				RequireLiveTerminal(State, Payload, Method),
				TerminalNumberOf(
					TerminalArgumentOf(Payload, 1, "processId", "pid"),

					Method,

					"ProcessID",
				),
			];
		},
	);

	AddTerminal(
		"$activateLink",

		"$activateLink",

		(Payload: any, State: ReverseState) => {
			const Method = "$activateLink";

			return [
				RequireLiveTerminal(State, Payload, Method),
				TerminalNumberOf(
					TerminalArgumentOf(Payload, 1, "linkId"),

					Method,

					"LinkId",
				),
			];
		},
	);

	AddTerminal(
		"$acceptTerminalInteraction",

		"$acceptTerminalInteraction",

		(Payload: any, State: ReverseState) => {
			return [
				RequireLiveTerminal(
					State,

					Payload,

					"$acceptTerminalInteraction",
				),
			];
		},
	);

	AddTerminal(
		"$initEnvironmentVariableCollections",

		"$initEnvironmentVariableCollections",

		(Payload: any) => {
			return [
				Array.isArray(Payload)

					? Payload
					: Array.isArray(Payload?.collections)

						? Payload.collections
						: [],
			];
		},
	);

	AddShell(
		"$shellIntegrationChange",

		"$shellIntegrationChange",

		(Payload: any, State: ReverseState) => {
			return [
				RequireLiveTerminal(State, Payload, "$shellIntegrationChange"),
				TerminalArgumentOf(
					Payload,

					1,

					"supportsExecuteCommandApi",

					"supportsExecuteCommand",
				) === true,
			];
		},
	);

	AddShell(
		"$cwdChange",

		"$cwdChange",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(State, Payload, "$cwdChange");

			const Raw = TerminalArgumentOf(Payload, 1, "cwd");

			const Cwd = typeof Raw === "string" ? Raw : "";

			NoteTerminalPhase(State, ID, "CwdRequest");

			return [ID, Cwd];
		},
	);

	AddShell(
		"$shellExecutionStart",

		"$shellExecutionStart",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(
				State,

				Payload,

				"$shellExecutionStart",
			);

			const SupportsExecuteCommandApi =
				TerminalArgumentOf(
					Payload,

					1,

					"supportsExecuteCommandApi",

					"supportsExecuteCommand",
				) === true;

			const CommandLineRaw = TerminalArgumentOf(
				Payload,

				2,

				"commandLine",

				"command",
			);

			const CommandLine =
				typeof CommandLineRaw === "string" ? CommandLineRaw : "";

			const ConfidenceRaw = TerminalArgumentOf(
				Payload,

				3,

				"confidence",
			);

			const Confidence =
				typeof ConfidenceRaw === "number" &&
				Number.isFinite(ConfidenceRaw)

					? ConfidenceRaw
					: 0;

			const IsTrusted =
				TerminalArgumentOf(Payload, 4, "isTrusted") === true;

			const CwdRaw = TerminalArgumentOf(Payload, 5, "cwd");

			return [
				ID,

				SupportsExecuteCommandApi,

				CommandLine,

				Confidence,

				IsTrusted,

				typeof CwdRaw === "string" ? CwdRaw : undefined,
			];
		},
	);

	AddShell(
		"$shellExecutionEnd",

		"$shellExecutionEnd",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(
				State,

				Payload,

				"$shellExecutionEnd",
			);

			const CommandLineRaw = TerminalArgumentOf(
				Payload,

				1,

				"commandLine",

				"command",
			);

			const CommandLine =
				typeof CommandLineRaw === "string" ? CommandLineRaw : "";

			const ConfidenceRaw = TerminalArgumentOf(
				Payload,

				2,

				"confidence",
			);

			const Confidence =
				typeof ConfidenceRaw === "number" &&
				Number.isFinite(ConfidenceRaw)

					? ConfidenceRaw
					: 0;

			const IsTrusted =
				TerminalArgumentOf(Payload, 3, "isTrusted") === true;

			const ExitCodeRaw = TerminalArgumentOf(
				Payload,

				4,

				"exitCode",
			);

			return [
				ID,
				CommandLine,
				Confidence,
				IsTrusted,
				typeof ExitCodeRaw === "number" && Number.isFinite(ExitCodeRaw)

					? ExitCodeRaw
					: undefined,
			];
		},
	);

	AddShell(
		"$shellExecutionData",

		"$shellExecutionData",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellExecutionData";

			return [
				RequireLiveTerminal(State, Payload, Method),
				TerminalStringOf(
					TerminalArgumentOf(Payload, 1, "data"),

					Method,

					"Data",
				),
			];
		},
	);

	AddShell(
		"$shellEnvChange",

		"$shellEnvChange",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(State, Payload, "$shellEnvChange");

			const KeysRaw = TerminalArgumentOf(
				Payload,

				1,

				"shellEnvKeys",

				"keys",
			);

			const ValuesRaw = TerminalArgumentOf(
				Payload,

				2,

				"shellEnvValues",

				"values",
			);

			return [
				ID,
				(Array.isArray(KeysRaw) ? KeysRaw : []).map((Each: any) =>
					String(Each ?? ""),
				),
				(Array.isArray(ValuesRaw) ? ValuesRaw : []).map((Each: any) =>
					String(Each ?? ""),
				),
				TerminalArgumentOf(Payload, 3, "isTrusted") === true,
			];
		},
	);

	AddTerminal(
		"$acceptDidExecuteCommand",

		"$acceptDidExecuteCommand",

		(Payload: any, State: ReverseState) => {
			const ID = RequireLiveTerminal(
				State,

				Payload,

				"$acceptDidExecuteCommand",
			);

			const Raw = TerminalArgumentOf(Payload, 1, "command");

			let Record: any;

			if (Raw && typeof Raw === "object" && !Array.isArray(Raw)) {
				Record = Raw;
			} else if (typeof Raw === "string") {
				Record = { commandLine: Raw };
			} else if (
				Payload &&
				typeof Payload === "object" &&
				!Array.isArray(Payload)
			) {
				Record = Payload;
			} else {
				Record = {};
			}

			return [
				ID,
				{
					commandLine:
						typeof Record.commandLine === "string"
							? Record.commandLine
							: typeof Record.command === "string"
								? Record.command
								: "",

					cwd:
						typeof Record.cwd === "string" ? Record.cwd : undefined,

					exitCode:
						typeof Record.exitCode === "number" &&
						Number.isFinite(Record.exitCode)

							? Record.exitCode
							: undefined,

					output:
						typeof Record.output === "string"
							? Record.output
							: undefined,
				} satisfies any,
			];
		},
	);

	AddShell(
		"$closeTerminal",

		"$closeTerminal",

		(Payload: any) => {
			return [TerminalIDOf(Payload, "$closeTerminal")];
		},
	);

	for (const [Alias, Canonical] of [
		[
			"ExtHostTerminalService$acceptTerminalOpened",

			"$acceptTerminalOpened",
		],

		[
			"ExtHostTerminalService$acceptTerminalClosed",

			"$acceptTerminalClosed",
		],

		[
			"ExtHostTerminalService$acceptActiveTerminalChanged",

			"$acceptActiveTerminalChanged",
		],

		[
			"ExtHostTerminalService$acceptTerminalProcessData",

			"$acceptTerminalProcessData",
		],
	] as const) {
		Routes[Alias] = TerminalAliasNotification(Canonical, Canonical);
	}

	return Routes;
};
