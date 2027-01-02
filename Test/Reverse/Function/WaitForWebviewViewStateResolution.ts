/**
 * # Cocoon/Test/Reverse/Function/WaitForWebviewViewStateResolution.ts: test body proving webview.viewState for a view waits for webview.resolveView.
 *
 * @module Test/Reverse/Function/WaitForWebviewViewStateResolution
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert view state is queued until webview.resolveView and applied on each update. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"webview.viewState",

		JSON.stringify({
			handle: "view-1",

			viewId: "land.view",

			visible: false,
		}),
	);

	expect(RPC.Calls).toEqual([]);

	await Reverse.Request(
		"webview.resolveView",

		JSON.stringify({ handle: "view-1", viewId: "land.view" }),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostWebviewViews.$resolveWebviewView",

			"ExtHostWebviewViews.$onDidChangeWebviewViewVisibility",
		],
	);

	expect(RPC.Calls[1]?.Args).toEqual(["view-1", false]);

	await Reverse.Notification(
		"webview.viewState",

		JSON.stringify({
			handle: "view-1",

			viewId: "land.view",

			visible: true,
		}),
	);

	expect(RPC.Calls[2]?.Method).toBe("$onDidChangeWebviewViewVisibility");

	expect(RPC.Calls[2]?.Args).toEqual(["view-1", true]);
};
