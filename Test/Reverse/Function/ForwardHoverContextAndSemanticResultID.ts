/**
 * # Cocoon/Test/Reverse/Function/ForwardHoverContextAndSemanticResultID.ts: test body proving language-feature routes forward optional hover context and previous semantic result ids.
 *
 * @module Test/Reverse/Function/ForwardHoverContextAndSemanticResultID
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import { MarkRelayedDocumentAdded } from "../../../Source/Protocol/Server/Function/ExtHost/DocumentRelayReadiness.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert hover context and previous semantic token result ids reach ExtHostLanguageFeatures. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	MarkRelayedDocumentAdded({ path: "/a.ts", scheme: "file" });

	MarkRelayedDocumentAdded({ path: "/s.ts", scheme: "file" });

	const Context = {
		verbosityRequest: {
			previousHover: { id: 7 },

			verbosityDelta: 1,
		},
	};

	await Reverse.Request(
		"$provideHover",

		JSON.stringify([
			5,

			{ $mid: 1, external: "file:///a.ts" },

			{ column: 3, lineNumber: 2 },

			Context,
		]),
	);

	await Reverse.Request(
		"$provideHover",

		JSON.stringify([
			5,

			{ $mid: 1, external: "file:///a.ts" },

			{ column: 3, lineNumber: 2 },
		]),
	);

	await Reverse.Request(
		"$provideDocumentSemanticTokens",

		JSON.stringify([5, { $mid: 1, external: "file:///s.ts" }, 42]),
	);

	await Reverse.Request(
		"$provideDocumentSemanticTokens",

		JSON.stringify([5, { $mid: 1, external: "file:///s.ts" }]),
	);

	await Reverse.Request(
		"$provideDocumentSemanticTokens",

		JSON.stringify([
			5,

			{ $mid: 1, external: "file:///s.ts" },

			{ previousResultId: 9 },
		]),
	);

	const Calls = RPC.Calls;

	expect(Calls[0]!.Method).toBe("$provideHover");

	expect(Calls[0]!.Args[3]).toEqual(Context);

	expect(Calls[1]!.Args[3]).toBeUndefined();

	expect(Calls[2]!.Method).toBe("$provideDocumentSemanticTokens");

	expect(Calls[2]!.Args[2]).toBe(42);

	expect(Calls[3]!.Args[2]).toBe(0);

	expect(Calls[4]!.Args[2]).toBe(9);

	for (const Call of Calls) {
		expect(Call.Args[Call.Args.length - 1]).toBe(CancellationTokenStub);
	}
};
