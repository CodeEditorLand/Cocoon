/**
 * # Cocoon/Test/Reverse/Function/LanguageFeatureAndSCMHistoryRoutes.ts: test body proving language-feature and SCM history routes reach their proxies.
 *
 * @module Test/Reverse/Function/LanguageFeatureAndSCMHistoryRoutes
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import { MarkRelayedDocumentAdded } from "../../../Source/Protocol/Server/Function/ExtHost/DocumentRelayReadiness.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

import FileURI from "./FileURI.js";

/** Assert paste, color presentation, formatting and SCM history routes reach their proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	MarkRelayedDocumentAdded({ path: "/a.ts", scheme: "file" });

	const URI = FileURI("/a.ts");

	await Reverse.Request(
		"$prepareDocumentPaste",

		JSON.stringify([
			5,

			{ $mid: 1, external: "file:///a.ts" },

			[{ range: {} }],

			{ items: [] },
		]),
	);

	await Reverse.Request(
		"$provideColorPresentations",

		JSON.stringify([
			5,

			{ $mid: 1, external: "file:///a.ts" },

			{ color: { red: 1 } },
		]),
	);

	await Reverse.Request(
		"$provideDocumentRangesFormattingEdits",

		JSON.stringify([
			5,

			{ $mid: 1, external: "file:///a.ts" },

			[{ range: {} }],

			{ options: {} },
		]),
	);

	await Reverse.Request(
		"scm.provideHistoryItemChanges",

		JSON.stringify({ handle: 7, historyItemID: "h1" }),
	);

	await Reverse.Request(
		"scm.provideHistoryItemRefs",

		JSON.stringify({ handle: 7, historyItemRefs: ["r1"] }),
	);

	await Reverse.Request(
		"scm.resolveHistoryItem",

		JSON.stringify({ handle: 7, historyItemID: "h1" }),
	);

	await Reverse.Request(
		"scm.resolveHistoryItemChatContext",

		JSON.stringify({ handle: 7, historyItemID: "h1" }),
	);

	await Reverse.Request(
		"scm.resolveHistoryItemChangeRangeChatContext",

		JSON.stringify({ handle: 7, historyItemID: "h1", path: "a.ts" }),
	);

	await Reverse.Request(
		"ExtHostSCM$resolveHistoryItemRefsCommonAncestor",

		JSON.stringify({ handle: 7, historyItemRefs: ["r1"] }),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostLanguageFeatures.$prepareDocumentPaste",

			"ExtHostLanguageFeatures.$provideColorPresentations",

			"ExtHostLanguageFeatures.$provideDocumentRangesFormattingEdits",

			"ExtHostSCM.$provideHistoryItemChanges",

			"ExtHostSCM.$provideHistoryItemRefs",

			"ExtHostSCM.$resolveHistoryItem",

			"ExtHostSCM.$resolveHistoryItemChatContext",

			"ExtHostSCM.$resolveHistoryItemChangeRangeChatContext",

			"ExtHostSCM.$resolveHistoryItemRefsCommonAncestor",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual([
		5,

		URI,

		[{ range: {} }],

		{ items: [] },

		CancellationTokenStub,
	]);

	expect(RPC.Calls[1]!.Args).toEqual([
		5,

		URI,

		{ color: { red: 1 } },

		CancellationTokenStub,
	]);

	expect(RPC.Calls[2]!.Args).toEqual([
		5,

		URI,

		[{ range: {} }],

		{ options: {} },

		CancellationTokenStub,
	]);

	expect(RPC.Calls[3]!.Args).toEqual([
		7,

		"h1",

		undefined,

		CancellationTokenStub,
	]);

	expect(RPC.Calls[4]!.Args).toEqual([7, ["r1"], CancellationTokenStub]);

	expect(RPC.Calls[5]!.Args).toEqual([7, "h1", CancellationTokenStub]);

	expect(RPC.Calls[6]!.Args).toEqual([7, "h1", CancellationTokenStub]);

	expect(RPC.Calls[7]!.Args).toEqual([
		7,

		"h1",

		undefined,

		"a.ts",

		CancellationTokenStub,
	]);

	expect(RPC.Calls[8]!.Args).toEqual([7, ["r1"], CancellationTokenStub]);
};
