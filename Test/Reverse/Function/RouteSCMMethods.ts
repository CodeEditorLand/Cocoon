/**
 * # Cocoon/Test/Reverse/Function/RouteSCMMethods.ts: test body proving scm.* routes call ExtHostSCM with normalized payloads.
 *
 * @module Test/Reverse/Function/RouteSCMMethods
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert scm.* routes forward handles, normalized URIs and options to ExtHostSCM. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	expect(
		await Reverse.Request(
			"scm.provideOriginalResource",

			JSON.stringify({ handle: 7, uri: "file:///a" }),
		),
	).toBe("null");

	await Reverse.Request(
		"scm.provideHistoryItems",

		JSON.stringify({ handle: 7, options: { limit: 10 } }),
	);

	await Reverse.Request(
		"scm.provideArtifactGroups",

		JSON.stringify({ handle: 7 }),
	);

	await Reverse.Request(
		"scm.provideArtifacts",

		JSON.stringify({ group: "g1", handle: 7 }),
	);

	await Reverse.Request(
		"scm.validateInput",

		JSON.stringify({ cursorPosition: 3, handle: 7, value: "msg" }),
	);

	expect(RPC.Calls[0]!.Shape).toBe("ExtHostSCM");

	expect(RPC.Calls[0]!.Method).toBe("$provideOriginalResource");

	expect(RPC.Calls[0]!.Args.slice(0, 2)).toEqual([
		7,

		{
			authority: "",

			fragment: "",

			path: "/a",

			query: "",

			scheme: "file",
		},
	]);

	expect(RPC.Calls[0]!.Args[2]).toBe(CancellationTokenStub);

	expect(RPC.Calls[1]!.Shape).toBe("ExtHostSCM");

	expect(RPC.Calls[1]!.Method).toBe("$provideHistoryItems");

	expect(RPC.Calls[1]!.Args.slice(0, 2)).toEqual([7, { limit: 10 }]);

	expect(RPC.Calls[1]!.Args[2]).toBe(CancellationTokenStub);

	expect(RPC.Calls[2]!.Method).toBe("$provideArtifactGroups");

	expect(RPC.Calls[2]!.Args[0]).toBe(7);

	expect(RPC.Calls[2]!.Args[1]).toBe(CancellationTokenStub);

	expect(RPC.Calls[3]!.Method).toBe("$provideArtifacts");

	expect(RPC.Calls[3]!.Args.slice(0, 2)).toEqual([7, "g1"]);

	expect(RPC.Calls[3]!.Args[2]).toBe(CancellationTokenStub);

	expect(RPC.Calls[4]!.Method).toBe("$validateInput");

	expect(RPC.Calls[4]!.Args).toEqual([7, "msg", 3]);
};
