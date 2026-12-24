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

import TerminalIdOf from "../Arguments/Function/TerminalIdOf.js";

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

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Data = TerminalArgumentOf(Payload, 1, "data", "input");

			const Text = TerminalStringOf(Data, Method, "Input");

			NoteTerminalPhase(State, Id, "Input");

			return [Id, Text];
		},
	);

	AddTerminal(
		"$acceptProcessShutdown",

		"$acceptProcessShutdown",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessShutdown";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Immediate =
				TerminalArgumentOf(
					Payload,

					1,

					"immediate",

					"isImmediate",
				) === true;

			NoteTerminalPhase(State, Id, "Shutdown");

			return [Id, Immediate];
		},
	);

	AddTerminal(
		"$acceptProcessRequestCwd",

		"$acceptProcessRequestCwd",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessRequestCwd";

			const Id = RequireLiveTerminal(State, Payload, Method);

			NoteTerminalPhase(State, Id, "CwdRequest");

			return [Id];
		},
	);

	AddTerminal(
		"$acceptProcessRequestInitialCwd",

		"$acceptProcessRequestInitialCwd",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessRequestInitialCwd";

			const Id = RequireLiveTerminal(State, Payload, Method);

			NoteTerminalPhase(State, Id, "CwdRequest");

			return [Id];
		},
	);

	AddTerminal(
		"$acceptProcessResize",

		"$acceptProcessResize",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessResize";

			const Id = RequireLiveTerminal(State, Payload, Method);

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

			NoteTerminalPhase(State, Id, "Resize");

			return [Id, Cols, Rows];
		},
	);

	AddTerminal(
		"$acceptProcessAckDataEvent",

		"$acceptProcessAckDataEvent",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptProcessAckDataEvent";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const CharCount = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "charCount", "count"),

				Method,

				"CharCount",
			);

			return [Id, CharCount];
		},
	);

	AddTerminal(
		"$acceptTerminalSelection",

		"$acceptTerminalSelection",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalSelection";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Raw = TerminalArgumentOf(Payload, 1, "selection");

			const Selection = typeof Raw === "string" ? Raw : undefined;

			NoteTerminalPhase(State, Id, "Selection");

			return [Id, Selection];
		},
	);

	AddTerminal(
		"$acceptDefaultProfile",

		"$acceptDefaultProfile",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptDefaultProfile";

			const { Profile, AutomationProfile } = DefaultProfilesOf(
				Payload,

				Method,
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
			const Method = "$acceptTerminalShellType";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const ShellType = ShellTypeOf(
				TerminalArgumentOf(Payload, 1, "shellType", "shell"),
			);

			return [Id, ShellType];
		},
	);

	AddTerminal(
		"$acceptTerminalDimensions",

		"$acceptTerminalDimensions",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalDimensions";

			const Id = RequireLiveTerminal(State, Payload, Method);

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

			NoteTerminalPhase(State, Id, "Resize");

			return [Id, Cols, Rows];
		},
	);

	AddTerminal(
		"$acceptTerminalMaximumDimensions",

		"$acceptTerminalMaximumDimensions",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalMaximumDimensions";

			const Id = RequireLiveTerminal(State, Payload, Method);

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

			NoteTerminalPhase(State, Id, "Resize");

			return [Id, Cols, Rows];
		},
	);

	AddTerminal(
		"$acceptTerminalTitleChange",

		"$acceptTerminalTitleChange",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalTitleChange";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Name = TerminalStringOf(
				TerminalArgumentOf(Payload, 1, "name", "title"),

				Method,

				"Name",
			);

			return [Id, Name];
		},
	);

	AddTerminal(
		"$acceptTerminalProcessId",

		"$acceptTerminalProcessId",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalProcessId";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const ProcessId = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "processId", "pid"),

				Method,

				"ProcessId",
			);

			return [Id, ProcessId];
		},
	);

	AddTerminal(
		"$activateLink",

		"$activateLink",

		(Payload: any, State: ReverseState) => {
			const Method = "$activateLink";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const LinkId = TerminalNumberOf(
				TerminalArgumentOf(Payload, 1, "linkId"),

				Method,

				"LinkId",
			);

			return [Id, LinkId];
		},
	);

	AddTerminal(
		"$acceptTerminalInteraction",

		"$acceptTerminalInteraction",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptTerminalInteraction";

			const Id = RequireLiveTerminal(State, Payload, Method);

			return [Id];
		},
	);

	AddTerminal(
		"$initEnvironmentVariableCollections",

		"$initEnvironmentVariableCollections",

		(Payload: any) => {
			const Collections = Array.isArray(Payload)
				? Payload
				: Array.isArray(Payload?.collections)
					? Payload.collections
					: [];

			return [Collections];
		},
	);

	AddShell(
		"$shellIntegrationChange",

		"$shellIntegrationChange",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellIntegrationChange";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const SupportsExecuteCommandApi =
				TerminalArgumentOf(
					Payload,

					1,

					"supportsExecuteCommandApi",

					"supportsExecuteCommand",
				) === true;

			return [Id, SupportsExecuteCommandApi];
		},
	);

	AddShell(
		"$cwdChange",

		"$cwdChange",

		(Payload: any, State: ReverseState) => {
			const Method = "$cwdChange";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Raw = TerminalArgumentOf(Payload, 1, "cwd");

			const Cwd = typeof Raw === "string" ? Raw : "";

			NoteTerminalPhase(State, Id, "CwdRequest");

			return [Id, Cwd];
		},
	);

	AddShell(
		"$shellExecutionStart",

		"$shellExecutionStart",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellExecutionStart";

			const Id = RequireLiveTerminal(State, Payload, Method);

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

			const Cwd = typeof CwdRaw === "string" ? CwdRaw : undefined;

			return [
				Id,

				SupportsExecuteCommandApi,

				CommandLine,

				Confidence,

				IsTrusted,

				Cwd,
			];
		},
	);

	AddShell(
		"$shellExecutionEnd",

		"$shellExecutionEnd",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellExecutionEnd";

			const Id = RequireLiveTerminal(State, Payload, Method);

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

			const ExitCode =
				typeof ExitCodeRaw === "number" && Number.isFinite(ExitCodeRaw)
					? ExitCodeRaw
					: undefined;

			return [Id, CommandLine, Confidence, IsTrusted, ExitCode];
		},
	);

	AddShell(
		"$shellExecutionData",

		"$shellExecutionData",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellExecutionData";

			const Id = RequireLiveTerminal(State, Payload, Method);

			const Data = TerminalStringOf(
				TerminalArgumentOf(Payload, 1, "data"),

				Method,

				"Data",
			);

			return [Id, Data];
		},
	);

	AddShell(
		"$shellEnvChange",

		"$shellEnvChange",

		(Payload: any, State: ReverseState) => {
			const Method = "$shellEnvChange";

			const Id = RequireLiveTerminal(State, Payload, Method);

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

			const Keys = (Array.isArray(KeysRaw) ? KeysRaw : []).map(
				(Each: any) => String(Each ?? ""),
			);

			const Values = (Array.isArray(ValuesRaw) ? ValuesRaw : []).map(
				(Each: any) => String(Each ?? ""),
			);

			const IsTrusted =
				TerminalArgumentOf(Payload, 3, "isTrusted") === true;

			return [Id, Keys, Values, IsTrusted];
		},
	);

	AddTerminal(
		"$acceptDidExecuteCommand",

		"$acceptDidExecuteCommand",

		(Payload: any, State: ReverseState) => {
			const Method = "$acceptDidExecuteCommand";

			const Id = RequireLiveTerminal(State, Payload, Method);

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

			const Command: any = {
				commandLine:
					typeof Record.commandLine === "string"
						? Record.commandLine
						: typeof Record.command === "string"
							? Record.command
							: "",

				cwd: typeof Record.cwd === "string" ? Record.cwd : undefined,

				exitCode:
					typeof Record.exitCode === "number" &&
					Number.isFinite(Record.exitCode)
						? Record.exitCode
						: undefined,

				output:
					typeof Record.output === "string"
						? Record.output
						: undefined,
			};

			return [Id, Command];
		},
	);

	AddShell(
		"$closeTerminal",

		"$closeTerminal",

		(Payload: any) => {
			const Method = "$closeTerminal";

			const Id = TerminalIdOf(Payload, Method);

			return [Id];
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
