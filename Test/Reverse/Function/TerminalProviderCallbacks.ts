/**
 * # Cocoon/Test/Reverse/Function/TerminalProviderCallbacks.ts: test body proving terminal provider callback routes reach ExtHostTerminalService.
 *
 * @module Test/Reverse/Function/TerminalProviderCallbacks
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert terminal provider completion, quick-fix and profile callbacks reach ExtHostTerminalService. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Request(
		"$provideTerminalCompletions",

		JSON.stringify(["provider-1", { cursor: "x" }]),
	);

	await Reverse.Request(
		"ExtHostTerminalService$provideTerminalCompletions",

		JSON.stringify({ id: "provider-2", options: {} }),
	);

	await Reverse.Request(
		"$provideTerminalQuickFixes",

		JSON.stringify(["provider-1", { command: "x" }]),
	);

	await Reverse.Request(
		"$createContributedProfileTerminal",

		JSON.stringify(["provider-1", { shell: "bash" }]),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostTerminalService.$provideTerminalCompletions",

			"ExtHostTerminalService.$provideTerminalCompletions",

			"ExtHostTerminalService.$provideTerminalQuickFixes",

			"ExtHostTerminalService.$createContributedProfileTerminal",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual([
		"provider-1",

		{ cursor: "x" },

		CancellationTokenStub,
	]);

	expect(RPC.Calls[1]!.Args).toEqual([
		"provider-2",

		{},

		CancellationTokenStub,
	]);

	expect(RPC.Calls[2]!.Args).toEqual([
		"provider-1",

		{ command: "x" },

		CancellationTokenStub,
	]);

	expect(RPC.Calls[3]!.Args).toEqual(["provider-1", { shell: "bash" }]);
};
