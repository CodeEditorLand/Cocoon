/**
 * # Cocoon/Test/Reverse/Function/StatusBarCommandAndDebugRequests.ts: test body proving status-bar, commands, content, tree and debug requests reach their proxies.
 *
 * @module Test/Reverse/Function/StatusBarCommandAndDebugRequests
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert status-bar, command, content-provider, tree and debug requests reach their proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Request(
		"ExtHostStatusBar$ProvideStatusbarTooltip",

		JSON.stringify(["entry-1"]),
	);

	await Reverse.Request(
		"ExtHostCommands$ExecuteContributedCommand",

		JSON.stringify(["cmd", [1, 2]]),
	);

	await Reverse.Request(
		"$provideTextDocumentContent",

		JSON.stringify([4, "file:///virtual.ts"]),
	);

	await Reverse.Request(
		"ExtHostDebug$resolveDebugConfiguration",

		JSON.stringify([7, "file:///w", { type: "node" }]),
	);

	await Reverse.Request(
		"ExtHostDebug$createDebugAdapterDescriptor",

		JSON.stringify([
			3,

			{
				configuration: { type: "node" },
				id: "s1",
				name: "Run",
				type: "node",
			},
		]),
	);

	expect(RPC.Calls[0]!.Shape).toBe("ExtHostStatusBar");

	expect(RPC.Calls[0]!.Method).toBe("$provideTooltip");

	expect(RPC.Calls[0]!.Args[0]).toBe("entry-1");

	expect(RPC.Calls[0]!.Args[1]).toBe(CancellationTokenStub);

	expect(RPC.Calls[1]!.Shape).toBe("ExtHostCommands");

	expect(RPC.Calls[1]!.Method).toBe("$executeContributedCommand");

	expect(RPC.Calls[1]!.Args).toEqual(["cmd", 1, 2]);

	expect(RPC.Calls[2]!.Shape).toBe("ExtHostDocumentContentProviders");

	expect(RPC.Calls[2]!.Method).toBe("$provideTextDocumentContent");

	expect(RPC.Calls[2]!.Args[0]).toBe(4);

	expect(RPC.Calls[2]!.Args[1].path).toBe("/virtual.ts");

	expect(RPC.Calls[3]!.Shape).toBe("ExtHostDebugService");

	expect(RPC.Calls[3]!.Method).toBe("$resolveDebugConfiguration");

	expect(RPC.Calls[3]!.Args.slice(0, 3)).toEqual([
		7,

		{
			authority: "",
			fragment: "",
			path: "/w",
			query: "",
			scheme: "file",
		},

		{ type: "node" },
	]);

	expect(RPC.Calls[3]!.Args[3]).toBe(CancellationTokenStub);

	expect(RPC.Calls[4]!.Method).toBe("$provideDebugAdapter");

	expect(RPC.Calls[4]!.Args[0]).toBe(3);

	await expect(
		Reverse.Request(
			"$provideTextDocumentContent",

			JSON.stringify(["file:///virtual.ts"]),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingHandle:$provideTextDocumentContent",
	});

	await expect(
		Reverse.Request(
			"ExtHostDebug$resolveDebugConfiguration",

			JSON.stringify(["node", { type: "node" }]),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message:
			"Cocoon:Reverse:MissingHandle:ExtHostDebug$resolveDebugConfiguration",
	});

	await expect(
		Reverse.Request(
			"ExtHostDebug$createDebugAdapterDescriptor",

			JSON.stringify(["node", {}]),
		),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message:
			"Cocoon:Reverse:MissingHandle:ExtHostDebug$createDebugAdapterDescriptor",
	});
};
