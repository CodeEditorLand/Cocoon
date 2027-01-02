/**
 * # Cocoon/Test/Reverse/Function/RebuildPasteDropAndHierarchyArguments.ts: test body proving language-feature paste, drop, hierarchy and lifecycle routes rebuild arguments.
 *
 * @module Test/Reverse/Function/RebuildPasteDropAndHierarchyArguments
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

import FileURI from "./FileURI.js";

/** Assert paste, drop, hierarchy and lifecycle routes rebuild arguments. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Request(
		"$providePasteEdits",

		JSON.stringify([
			5,

			9,

			{ $mid: 1, external: "file:///a.ts" },

			[{ range: {} }],

			{ items: [{ id: 1 }] },

			{ triggerKind: 1 },
		]),
	);

	await Reverse.Request(
		"$provideDocumentOnDropEdits",

		JSON.stringify([
			5,

			4,

			{ $mid: 1, external: "file:///b.ts" },

			{ character: 2, line: 1 },

			{ items: [{ id: 2 }] },
		]),
	);

	await Reverse.Request(
		"$provideCallHierarchyIncomingCalls",

		JSON.stringify([5, "session-1", "item-1"]),
	);

	await Reverse.Request(
		"$provideTypeHierarchySubtypes",

		JSON.stringify([5, { itemId: "item-2", sessionId: "session-2" }]),
	);

	await Reverse.Notification(
		"$releaseDocumentSemanticTokens",

		JSON.stringify([5, "result-1"]),
	);

	await Reverse.Request(
		"$resolvePasteEdit",

		JSON.stringify([5, "edit-1"]),
	);

	await Reverse.Notification(
		"$releasePasteEdits",

		JSON.stringify([5, "edit-1"]),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostLanguageFeatures.$providePasteEdits",

			"ExtHostLanguageFeatures.$provideDocumentOnDropEdits",

			"ExtHostLanguageFeatures.$provideCallHierarchyIncomingCalls",

			"ExtHostLanguageFeatures.$provideTypeHierarchySubtypes",

			"ExtHostLanguageFeatures.$releaseDocumentSemanticTokens",

			"ExtHostLanguageFeatures.$resolvePasteEdit",

			"ExtHostLanguageFeatures.$releasePasteEdits",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual([
		5,

		9,

		FileURI("/a.ts"),

		[{ range: {} }],

		{ items: [{ id: 1 }] },

		{ triggerKind: 1 },

		CancellationTokenStub,
	]);

	expect(RPC.Calls[1]!.Args).toEqual([
		5,

		4,

		FileURI("/b.ts"),

		{ column: 2, lineNumber: 1 },

		{ items: [{ id: 2 }] },

		CancellationTokenStub,
	]);

	expect(RPC.Calls[2]!.Args).toEqual([
		5,

		"session-1",

		"item-1",

		CancellationTokenStub,
	]);

	expect(RPC.Calls[3]!.Args).toEqual([
		5,

		"session-2",

		"item-2",

		CancellationTokenStub,
	]);

	expect(RPC.Calls[4]!.Args).toEqual([5, "result-1"]);

	expect(RPC.Calls[5]!.Args).toEqual([
		5,

		"edit-1",

		CancellationTokenStub,
	]);

	expect(RPC.Calls[6]!.Args).toEqual([5, "edit-1"]);
};
