/**
 * # Cocoon/Test/Reverse/Function/WebviewViewStatePanels.ts: test body proving webview.viewState for panels builds the handle map and converts viewColumn.
 *
 * @module Test/Reverse/Function/WebviewViewStatePanels
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert panel view state builds the handle map and converts viewColumn to the zero-based position. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	await CreateReverse(RPC, ExtHostContext).Notification(
		"webview.viewState",

		JSON.stringify({
			active: true,

			handle: "panel-1",

			viewColumn: 1,

			visible: true,
		}),
	);

	expect(RPC.Calls).toEqual([
		{
			Args: [
				{
					"panel-1": { active: true, position: 0, visible: true },
				},
			],

			Method: "$onDidChangeWebviewPanelViewStates",

			Shape: "ExtHostWebviewPanels",
		},
	]);
};
