/**
 * # Cocoon/Test/Reverse/Function/CoverEveryLifecycleSender.ts: test body proving language-feature prepare/resolve/release/inline lifecycle routes cover every sender.
 *
 * @module Test/Reverse/Function/CoverEveryLifecycleSender
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import { MarkRelayedDocumentAdded } from "../../../Source/Protocol/Server/Function/ExtHost/DocumentRelayReadiness.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

import FileURI from "./FileURI.js";

/** Assert prepare, resolve, release and inline lifecycle routes cover every sender. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	MarkRelayedDocumentAdded({ path: "/orig.ts", scheme: "file" });

	MarkRelayedDocumentAdded({ path: "/mod.ts", scheme: "file" });

	MarkRelayedDocumentAdded({ path: "/r.ts", scheme: "file" });

	type Case = {
		Args: any[];

		Key: string;

		Kind: "Notification" | "Request";

		Payload: any[];
	};

	const ResolveCase = (Key: string, ID: any): Case => ({
		Args: [5, ID, CancellationTokenStub],

		Key,

		Kind: "Request",

		Payload: [5, ID],
	});

	const ReleaseCase = (Key: string, ID: any): Case => ({
		Args: [5, ID],

		Key,

		Kind: "Notification",

		Payload: [5, ID],
	});

	const InlineCase = (Key: string, Rest: any[]): Case => ({
		Args: [5, ...Rest],

		Key,

		Kind: "Notification",

		Payload: [5, ...Rest],
	});

	const Cases: Case[] = [
		{
			Args: [
				5,

				FileURI("/orig.ts"),

				1,

				FileURI("/mod.ts"),

				2,

				{ changes: [{ a: 1 }] },

				CancellationTokenStub,
			],

			Key: "$provideStructuralDiff",

			Kind: "Request",

			Payload: [
				5,

				{ $mid: 1, external: "file:///orig.ts" },

				1,

				{ $mid: 1, external: "file:///mod.ts" },

				2,

				{ changes: [{ a: 1 }] },
			],
		},

		{
			Args: [
				5,

				FileURI("/r.ts"),

				{ column: 3, lineNumber: 2 },

				CancellationTokenStub,
			],

			Key: "$resolveRenameLocation",

			Kind: "Request",

			Payload: [
				5,

				{ $mid: 1, external: "file:///r.ts" },

				{ character: 3, line: 2 },
			],
		},

		ResolveCase("$resolveCodeLens", { id: "lens" }),

		ResolveCase("$resolveDocumentLink", "link-1"),

		ResolveCase("$resolveDropEdit", "drop-1"),

		ResolveCase("$resolveInlayHint", "hint-1"),

		ResolveCase("$resolveWorkspaceSymbol", { name: "sym" }),

		ReleaseCase("$releaseCallHierarchy", "session-1"),

		ReleaseCase("$releaseCodeActions", "action-1"),

		ReleaseCase("$releaseCodeLenses", "lens-1"),

		ReleaseCase("$releaseDocumentLinks", "link-1"),

		ReleaseCase("$releaseDocumentOnDropEdits", "drop-1"),

		ReleaseCase("$releaseInlayHints", "hint-1"),

		ReleaseCase("$releaseSignatureHelp", "sig-1"),

		ReleaseCase("$releaseTypeHierarchy", "type-1"),

		ReleaseCase("$releaseWorkspaceSymbols", "sym-1"),

		InlineCase("$handleInlineCompletionPartialAccept", [
			"pid",

			0,

			2,

			{ acceptedCharacters: "ab" },
		]),

		InlineCase("$handleInlineCompletionEndOfLifetime", [
			"pid",

			0,

			"reason",
		]),

		InlineCase("$handleInlineCompletionRejection", ["pid", 0]),

		InlineCase("$handleInlineCompletionSetCurrentModelId", ["model-1"]),

		InlineCase("$handleInlineCompletionSetProviderOption", [
			"option-1",

			"value-1",
		]),
	];

	for (const Case of Cases) {
		if (Case.Kind === "Request") {
			await Reverse.Request(Case.Key, JSON.stringify(Case.Payload));
		} else {
			await Reverse.Notification(
				Case.Key,

				JSON.stringify(Case.Payload),
			);
		}
	}

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		Cases.map((Case) => `ExtHostLanguageFeatures.${Case.Key}`),
	);

	for (const [Index, Case] of Cases.entries()) {
		expect(RPC.Calls[Index]!.Shape).toBe("ExtHostLanguageFeatures");

		expect(RPC.Calls[Index]!.Args).toEqual(Case.Args);
	}
};
