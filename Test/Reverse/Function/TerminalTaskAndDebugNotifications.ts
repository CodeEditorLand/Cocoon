/**
 * # Cocoon/Test/Reverse/Function/TerminalTaskAndDebugNotifications.ts: test body proving terminal, task, authentication, debug and tree notifications reach their proxies.
 *
 * @module Test/Reverse/Function/TerminalTaskAndDebugNotifications
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert terminal, task, authentication, debug and tree notifications reach their proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"$acceptTerminalOpened",

		JSON.stringify({ id: 1, name: "bash", pid: 42 }),
	);

	await Reverse.Notification(
		"$acceptTerminalProcessData",

		JSON.stringify([1, "hi"]),
	);

	await Reverse.Notification(
		"$acceptTerminalProcessExit",

		JSON.stringify([1]),
	);

	await Reverse.Notification(
		"$acceptTerminalClosed",

		JSON.stringify({ id: 1 }),
	);

	await Reverse.Notification(
		"$acceptActiveTerminalChanged",

		JSON.stringify({ id: null }),
	);

	await Reverse.Notification(
		"$acceptTerminalStateChanged",

		JSON.stringify([{ id: 2, interactedWith: true }]),
	);

	await Reverse.Notification(
		"$acceptTerminalShellIntegrationActivated",

		JSON.stringify({ id: 2 }),
	);

	await Reverse.Notification(
		"$acceptTerminalCwdChange",

		JSON.stringify({ cwd: "/tmp", id: 2 }),
	);

	await Reverse.Notification(
		"$acceptTerminalShellExecutionStart",

		JSON.stringify({ commandLine: "ls", cwd: "/tmp", id: 2 }),
	);

	await Reverse.Notification(
		"$acceptTerminalShellExecutionEnd",

		JSON.stringify({
			commandLine: "ls",
			cwd: "/tmp",
			exitCode: 0,
			id: 2,
		}),
	);

	await Reverse.Notification(
		"$acceptExecutedTerminalCommand",

		JSON.stringify({
			commandLine: "ls",
			cwd: "/tmp",
			exitCode: 0,
			id: 2,
		}),
	);

	await Reverse.Notification(
		"ExtHostTaskService$onDidStartTask",

		JSON.stringify([
			{ id: "t1", task: { definition: { type: "shell" } } },

			0,

			{ type: "shell" },
		]),
	);

	await Reverse.Notification(
		"ExtHostTaskService$onDidStartTaskProcess",

		JSON.stringify([{ id: "t1", processId: 42 }]),
	);

	await Reverse.Notification(
		"ExtHostTaskService$onDidEndTaskProcess",

		JSON.stringify([{ exitCode: 0, id: "t1" }]),
	);

	await Reverse.Notification(
		"ExtHostTaskService$onDidEndTask",

		JSON.stringify([{ id: "t1" }]),
	);

	await Reverse.Notification(
		"$onDidChangeAuthenticationSessions",

		JSON.stringify({ providerId: "github" }),
	);

	await Reverse.Notification(
		"ExtHostDebug$onDidStartDebugSession",

		JSON.stringify([
			{
				configuration: { type: "node" },
				id: "s1",
				name: "Run",
				type: "node",
			},
		]),
	);

	await Reverse.Notification(
		"ExtHostDebug$onDidTerminateDebugSession",

		JSON.stringify([{ id: "s1" }]),
	);

	await Reverse.Notification(
		"$treeView:selectionChanged",

		JSON.stringify({
			focus: "a",
			selectedHandles: ["a"],
			viewId: "v",
		}),
	);

	await Reverse.Notification(
		"$treeView:expandElement",

		JSON.stringify({
			elementHandle: "a",
			expanded: true,
			viewId: "v",
		}),
	);

	await Reverse.Notification(
		"$treeView:collapseElement",

		JSON.stringify({
			elementHandle: "a",
			expanded: false,
			viewId: "v",
		}),
	);

	await Reverse.Notification(
		"$treeView:visibilityChanged",

		JSON.stringify({ viewId: "v", visible: true }),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostTerminalService.$acceptTerminalOpened",

			"ExtHostTerminalService.$acceptTerminalProcessId",

			"ExtHostTerminalService.$acceptTerminalProcessData",

			"ExtHostTerminalService.$acceptTerminalClosed",

			"ExtHostTerminalService.$acceptTerminalClosed",

			"ExtHostTerminalService.$acceptActiveTerminalChanged",

			"ExtHostTerminalService.$acceptTerminalInteraction",

			"ExtHostTerminalShellIntegration.$shellIntegrationChange",

			"ExtHostTerminalShellIntegration.$cwdChange",

			"ExtHostTerminalShellIntegration.$shellExecutionStart",

			"ExtHostTerminalShellIntegration.$shellExecutionEnd",

			"ExtHostTerminalService.$acceptDidExecuteCommand",

			"ExtHostTask.$onDidStartTask",

			"ExtHostTask.$onDidStartTaskProcess",

			"ExtHostTask.$onDidEndTaskProcess",

			"ExtHostTask.$OnDidEndTask",

			"ExtHostAuthentication.$onDidChangeAuthenticationSessions",

			"ExtHostDebugService.$acceptDebugSessionStarted",

			"ExtHostDebugService.$acceptDebugSessionTerminated",

			"ExtHostTreeViews.$setSelectionAndFocus",

			"ExtHostTreeViews.$setExpanded",

			"ExtHostTreeViews.$setExpanded",

			"ExtHostTreeViews.$setVisible",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual([
		1,

		undefined,

		"bash",

		{ name: "bash" },
	]);

	expect(RPC.Calls[1]!.Args).toEqual([1, 42]);

	expect(RPC.Calls[2]!.Args).toEqual([1, "hi"]);

	expect(RPC.Calls[3]!.Args).toEqual([1, undefined, undefined]);

	expect(RPC.Calls[4]!.Args).toEqual([1, undefined, undefined]);

	expect(RPC.Calls[5]!.Args).toEqual([null]);

	expect(RPC.Calls[6]!.Args).toEqual([2]);

	expect(RPC.Calls[7]!.Args).toEqual([2, false]);

	expect(RPC.Calls[8]!.Args).toEqual([2, "/tmp"]);

	expect(RPC.Calls[9]!.Args).toEqual([2, false, "ls", 0, false, "/tmp"]);

	expect(RPC.Calls[10]!.Args).toEqual([2, "ls", 0, false, 0]);

	expect(RPC.Calls[11]!.Args).toEqual([
		2,

		{
			commandLine: "ls",
			cwd: "/tmp",
			exitCode: 0,
			output: undefined,
		},
	]);

	expect(RPC.Calls[12]!.Args.slice(0, 3)).toEqual([
		{ id: "t1", task: { definition: { type: "shell" } } },

		0,

		{ type: "shell" },
	]);

	expect(RPC.Calls[13]!.Args).toEqual([{ id: "t1", processId: 42 }]);

	expect(RPC.Calls[14]!.Args).toEqual([{ exitCode: 0, id: "t1" }]);

	expect(RPC.Calls[15]!.Args.slice(0, 1)).toEqual([{ id: "t1" }]);

	expect(RPC.Calls[16]!.Args).toEqual(["github", "github", undefined]);

	expect(RPC.Calls[17]!.Args).toEqual([
		{
			configuration: { type: "node" },
			id: "s1",
			name: "Run",
			type: "node",
		},
	]);

	expect(RPC.Calls[18]!.Args).toEqual([{ id: "s1" }]);

	expect(RPC.Calls[19]!.Args).toEqual(["v", ["a"], "a"]);

	expect(RPC.Calls[20]!.Args).toEqual(["v", "a", true]);

	expect(RPC.Calls[21]!.Args).toEqual(["v", "a", false]);

	expect(RPC.Calls[22]!.Args).toEqual(["v", true]);
};
