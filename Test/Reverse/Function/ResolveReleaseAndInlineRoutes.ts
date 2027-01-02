/**
 * # Cocoon/Test/Reverse/Function/ResolveReleaseAndInlineRoutes.ts: test body proving language-feature resolve, release and inline routes reach ExtHostLanguageFeatures.
 *
 * @module Test/Reverse/Function/ResolveReleaseAndInlineRoutes
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert resolve, release and inline-completion routes reach ExtHostLanguageFeatures. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Request(
		"$resolveCompletionItem",

		JSON.stringify([5, 11]),
	);

	await Reverse.Request(
		"$resolveCodeAction",

		JSON.stringify([5, "action-1"]),
	);

	await Reverse.Notification(
		"$releaseCompletionItems",

		JSON.stringify([5, [1, 2]]),
	);

	await Reverse.Notification(
		"$releaseHover",

		JSON.stringify([5, "hover-1"]),
	);

	await Reverse.Notification(
		"$handleInlineCompletionDidShow",

		JSON.stringify([5, 3, { item: true }]),
	);

	await Reverse.Notification(
		"$freeInlineCompletionsList",

		JSON.stringify([5, [1, 2]]),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostLanguageFeatures.$resolveCompletionItem",

			"ExtHostLanguageFeatures.$resolveCodeAction",

			"ExtHostLanguageFeatures.$releaseCompletionItems",

			"ExtHostLanguageFeatures.$releaseHover",

			"ExtHostLanguageFeatures.$handleInlineCompletionDidShow",

			"ExtHostLanguageFeatures.$freeInlineCompletionsList",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual([5, 11, CancellationTokenStub]);

	expect(RPC.Calls[1]!.Args).toEqual([
		5,

		"action-1",

		CancellationTokenStub,
	]);

	expect(RPC.Calls[2]!.Args).toEqual([5, [1, 2]]);

	expect(RPC.Calls[3]!.Args).toEqual([5, "hover-1"]);

	expect(RPC.Calls[4]!.Args).toEqual([5, 3, { item: true }]);

	expect(RPC.Calls[5]!.Args).toEqual([5, [1, 2]]);
};
