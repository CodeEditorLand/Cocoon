/**
 * # Cocoon/Test/Reverse/Function/WorkspaceTrustMCPAndEditSessionRoutes.ts: test body proving workspace trust, MCP, debug-visualizer and edit-session routes reach their proxies.
 *
 * @module Test/Reverse/Function/WorkspaceTrustMCPAndEditSessionRoutes
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

import FileURI from "./FileURI.js";

/** Assert workspace trust, MCP, debug-visualizer and edit-session routes reach their proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification("$onDidGrantWorkspaceTrust", "{}");

	await Reverse.Notification(
		"ExtHostWorkspace$onDidChangeWorkspaceTrustedFolders",

		"{}",
	);

	await Reverse.Notification(
		"$onDidChangeMcpServerDefinitions",

		JSON.stringify({ servers: [{ id: "s1" }] }),
	);

	await Reverse.Notification(
		"$sendMessage",

		JSON.stringify({
			id: "s1",
			message: { jsonrpc: "2.0" },
		}),
	);

	await Reverse.Notification(
		"$stopMcp",

		JSON.stringify({ id: "s1" }),
	);

	await Reverse.Request(
		"$resolveMcpLaunch",

		JSON.stringify({ collectionId: "c1", label: "Label" }),
	);

	await Reverse.Request(
		"ExtHostMcp$resolveMcpLaunch",

		JSON.stringify(["c2", "Label 2"]),
	);

	await Reverse.Request(
		"ExtHostDebugService$provideDebugVisualizers",

		JSON.stringify(["ext.one", "v1", { x: 1 }]),
	);

	await Reverse.Request(
		"ExtHostDebugService$getVisualizerTreeItem",

		JSON.stringify({ element: { id: 1 }, treeId: "t1" }),
	);

	await Reverse.Notification(
		"ExtHostDebugService$executeDebugVisualizerCommand",

		JSON.stringify({ id: "v1" }),
	);

	const URI = FileURI("/w");

	await Reverse.Request(
		"ExtHostWorkspace$getEditSessionIdentifier",

		JSON.stringify({
			workspaceFolder: { $mid: 1, external: "file:///w" },
		}),
	);

	await Reverse.Request(
		"ExtHostWorkspace$provideEditSessionIdentityMatch",

		JSON.stringify({
			identity1: "i1",
			identity2: "i2",
			workspaceFolder: { external: "file:///w" },
		}),
	);

	await Reverse.Request(
		"ExtHostWorkspace$onWillCreateEditSessionIdentity",

		JSON.stringify({
			timeout: 2500,
			workspaceFolder: { external: "file:///w" },
		}),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostWorkspace.$onDidGrantWorkspaceTrust",

			"ExtHostWorkspace.$onDidChangeWorkspaceTrustedFolders",

			"ExtHostMcp.$onDidChangeMcpServerDefinitions",

			"ExtHostMcp.$sendMessage",

			"ExtHostMcp.$stopMcp",

			"ExtHostMcp.$resolveMcpLaunch",

			"ExtHostMcp.$resolveMcpLaunch",

			"ExtHostDebugService.$provideDebugVisualizers",

			"ExtHostDebugService.$getVisualizerTreeItem",

			"ExtHostDebugService.$executeDebugVisualizerCommand",

			"ExtHostWorkspace.$getEditSessionIdentifier",

			"ExtHostWorkspace.$provideEditSessionIdentityMatch",

			"ExtHostWorkspace.$onWillCreateEditSessionIdentity",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual([]);

	expect(RPC.Calls[1]!.Args).toEqual([]);

	expect(RPC.Calls[2]!.Args).toEqual([[{ id: "s1" }]]);

	expect(RPC.Calls[3]!.Args).toEqual(["s1", { jsonrpc: "2.0" }]);

	expect(RPC.Calls[4]!.Args).toEqual(["s1"]);

	expect(RPC.Calls[5]!.Args).toEqual(["c1", "Label"]);

	expect(RPC.Calls[6]!.Args).toEqual(["c2", "Label 2"]);

	expect(RPC.Calls[7]!.Args).toEqual([
		"ext.one",

		"v1",

		{ x: 1 },

		CancellationTokenStub,
	]);

	expect(RPC.Calls[8]!.Args).toEqual(["t1", { id: 1 }]);

	expect(RPC.Calls[9]!.Args).toEqual(["v1"]);

	expect(RPC.Calls[10]!.Args).toEqual([URI, CancellationTokenStub]);

	expect(RPC.Calls[11]!.Args).toEqual([
		URI,

		"i1",

		"i2",

		CancellationTokenStub,
	]);

	expect(RPC.Calls[12]!.Args).toEqual([URI, CancellationTokenStub, 2500]);
};
