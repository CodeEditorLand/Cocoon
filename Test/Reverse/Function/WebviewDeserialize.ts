/**
 * # Cocoon/Test/Reverse/Function/WebviewDeserialize.ts: test body proving webview.deserialize calls ExtHostWebviewPanels.$deserializeWebviewPanel.
 *
 * @module Test/Reverse/Function/WebviewDeserialize
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert webview.deserialize forwards panel handle, view type, init data and position. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	const InitData = {
		active: true,

		panelOptions: { retainContextWhenHidden: true },

		state: { count: 2 },

		title: "Restored",

		webviewOptions: { enableScripts: true },
	};

	expect(
		await Reverse.Request(
			"webview.deserialize",

			JSON.stringify({
				handle: "panel-9",

				initData: InitData,

				position: 1,

				viewType: "land.view",
			}),
		),
	).toBe("null");

	expect(RPC.Calls).toEqual([
		{
			Args: ["panel-9", "land.view", InitData, 1],

			Method: "$deserializeWebviewPanel",

			Shape: "ExtHostWebviewPanels",
		},
	]);

	await Reverse.Request(
		"webview.deserialize",

		JSON.stringify({ handle: "panel-10", viewType: "land.view" }),
	);

	expect(RPC.Calls[1]!.Args).toEqual([
		"panel-10",

		"land.view",

		{
			active: false,

			panelOptions: {},

			title: "",

			webviewOptions: {},
		},

		0,
	]);
};
