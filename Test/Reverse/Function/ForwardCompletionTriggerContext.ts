/**
 * # Cocoon/Test/Reverse/Function/ForwardCompletionTriggerContext.ts: test body proving language-feature completion routes forward trigger context, position and cancellation.
 *
 * @module Test/Reverse/Function/ForwardCompletionTriggerContext
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import { MarkRelayedDocumentAdded } from "../../../Source/Protocol/Server/Function/ExtHost/DocumentRelayReadiness.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert completion routes forward trigger context, document position and a cancellation stub. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	MarkRelayedDocumentAdded({ path: "/a.ts", scheme: "file" });

	expect(
		await Reverse.Request(
			"$provideCompletionItems",

			JSON.stringify([
				8,

				{ $mid: 1, external: "file:///a.ts" },

				{ column: 10, lineNumber: 14 },

				{ triggerCharacter: ".", triggerKind: 1 },

				null,
			]),
		),
	).toBe("null");

	await Reverse.Request(
		"$resolveCompletionItem",

		JSON.stringify([8, [12, 0]]),
	);

	await Reverse.Request(
		"$provideWorkspaceSymbols",

		JSON.stringify([9, "fibonacci"]),
	);

	const Calls = RPC.Calls;

	expect(Calls).toHaveLength(3);

	expect(Calls[0]!.Shape).toBe("ExtHostLanguageFeatures");

	expect(Calls[0]!.Method).toBe("$provideCompletionItems");

	expect(Calls[0]!.Args.slice(0, 4)).toEqual([
		8,

		{
			authority: "",

			fragment: "",

			path: "/a.ts",

			query: "",

			scheme: "file",
		},

		{ column: 10, lineNumber: 14 },

		{ triggerCharacter: ".", triggerKind: 1 },
	]);

	expect(Calls[0]!.Args[4]).toBe(CancellationTokenStub);

	expect(Calls[0]!.Args).toHaveLength(5);

	expect(Calls[1]!.Method).toBe("$resolveCompletionItem");

	expect(Calls[1]!.Args).toEqual([8, [12, 0], CancellationTokenStub]);

	expect(Calls[2]!.Method).toBe("$provideWorkspaceSymbols");

	expect(Calls[2]!.Args).toEqual([9, "fibonacci", CancellationTokenStub]);
};
