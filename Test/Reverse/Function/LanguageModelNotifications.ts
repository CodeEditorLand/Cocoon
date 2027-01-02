/**
 * # Cocoon/Test/Reverse/Function/LanguageModelNotifications.ts: test body proving language-model model, access-list and tool notifications reach their proxies.
 *
 * @module Test/Reverse/Function/LanguageModelNotifications
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert language-model model, access-list and tool notifications reach their proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"ExtHostChatProvider$onChatModelsChange",

		"{}",
	);

	await Reverse.Notification(
		"ExtHostChatProvider$updateModelAccesslist",

		JSON.stringify({
			data: [
				{
					enabled: true,
					from: "Acme.Ext",
					to: { value: "Other.Ext" },
				},
			],
		}),
	);

	await Reverse.Notification(
		"ExtHostLanguageModelTools$onDidChangeTools",

		JSON.stringify({
			tools: [{ displayName: "Tool", id: "tool-1" }],
		}),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostChatProvider.$onChatModelsChange",

			"ExtHostChatProvider.$updateModelAccesslist",

			"ExtHostLanguageModelTools.$onDidChangeTools",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual([]);

	expect(RPC.Calls[1]!.Args).toEqual([
		[
			{
				enabled: true,
				from: { _lower: "acme.ext", value: "Acme.Ext" },
				to: { _lower: "other.ext", value: "Other.Ext" },
			},
		],
	]);

	expect(RPC.Calls[2]!.Args).toEqual([
		[{ displayName: "Tool", id: "tool-1" }],
	]);
};
