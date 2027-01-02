/**
 * # Cocoon/Test/Reverse/Function/LowFrequencyCallbacks.ts: test body proving low-frequency callbacks reach the vanilla ExtHost proxies.
 *
 * @module Test/Reverse/Function/LowFrequencyCallbacks
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert low-frequency output, workspace, task and share callbacks reach the vanilla proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"$setVisibleChannel",

		JSON.stringify({ channelId: "out" }),
	);

	await Reverse.Notification(
		"ExtHostStatusBar$acceptStaticEntries",

		JSON.stringify([{ entryId: "a" }]),
	);

	await Reverse.Notification(
		"$onMissingCsp",

		JSON.stringify([7, "ext.id"]),
	);

	await Reverse.Notification(
		"$onDidChangeActiveNativeWindowHandle",

		JSON.stringify("abc"),
	);

	await Reverse.Notification(
		"$acceptWorkspaceFolderLocations",

		JSON.stringify([[{ folder: { path: "/w" }, locations: [] }]]),
	);

	await Reverse.Notification(
		"$handleTextSearchResult",

		JSON.stringify([{ resource: { path: "/a" }, results: [] }, 3]),
	);

	await Reverse.Notification(
		"$onDidStartTaskProblemMatchers",

		JSON.stringify({ execution: { id: "t" } }),
	);

	await Reverse.Notification(
		"ExtHostTaskService$onDidEndTaskProblemMatchers",

		JSON.stringify([{ execution: { id: "t" }, hasErrors: true }]),
	);

	await Reverse.Request(
		"$provideShare",

		JSON.stringify([4, { id: "s" }]),
	);

	await Reverse.Request(
		"$provideCanonicalUri",

		JSON.stringify([{ path: "/a" }, "git"]),
	);

	await Reverse.Request(
		"$resolveTask",

		JSON.stringify([5, { name: "t" }]),
	);

	await Reverse.Request(
		"$resolveVariables",

		JSON.stringify([
			{ path: "/w" },

			{ process: { name: "x" }, variables: ["${a}"] },
		]),
	);

	await Reverse.Request(
		"$findExecutable",

		JSON.stringify(["node", "/w", ["/bin"]]),
	);

	await Reverse.Request("$jsonTasksSupported", JSON.stringify([]));

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostOutputService.$setVisibleChannel",

			"ExtHostStatusBar.$acceptStaticEntries",

			"ExtHostWebviews.$onMissingCsp",

			"ExtHostWindow.$onDidChangeActiveNativeWindowHandle",

			"ExtHostWorkspace.$acceptWorkspaceFolderLocations",

			"ExtHostWorkspace.$handleTextSearchResult",

			"ExtHostTask.$onDidStartTaskProblemMatchers",

			"ExtHostTask.$onDidEndTaskProblemMatchers",

			"ExtHostShare.$provideShare",

			"ExtHostWorkspace.$provideCanonicalUri",

			"ExtHostTask.$resolveTask",

			"ExtHostTask.$resolveVariables",

			"ExtHostTask.$findExecutable",

			"ExtHostTask.$jsonTasksSupported",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual(["out"]);

	expect(RPC.Calls[1]!.Args).toEqual([[{ entryId: "a" }]]);

	expect(RPC.Calls[2]!.Args).toEqual([7, "ext.id"]);

	expect(RPC.Calls[3]!.Args).toEqual(["abc"]);

	expect(RPC.Calls[4]!.Args).toEqual([
		[{ folder: { path: "/w" }, locations: [] }],
	]);

	expect(RPC.Calls[5]!.Args).toEqual([
		{ resource: { path: "/a" }, results: [] },

		3,
	]);

	expect(RPC.Calls[6]!.Args).toEqual([{ execution: { id: "t" } }]);

	expect(RPC.Calls[7]!.Args).toEqual([
		{ execution: { id: "t" }, hasErrors: true },
	]);

	expect(RPC.Calls[8]!.Args).toEqual([
		4,

		{ id: "s" },

		CancellationTokenStub,
	]);

	expect(RPC.Calls[9]!.Args).toEqual([
		{ path: "/a" },

		"git",

		CancellationTokenStub,
	]);

	expect(RPC.Calls[10]!.Args).toEqual([5, { name: "t" }]);

	expect(RPC.Calls[11]!.Args).toEqual([
		{ path: "/w" },

		{ process: { name: "x" }, variables: ["${a}"] },
	]);

	expect(RPC.Calls[12]!.Args).toEqual(["node", "/w", ["/bin"]]);

	expect(RPC.Calls[13]!.Args).toEqual([]);
};
