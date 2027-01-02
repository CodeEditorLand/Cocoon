/**
 * # Cocoon/Test/Reverse/Function/WebviewDisposePanelsAndViews.ts: test body proving webview.dispose routes panels and views to their own dispose methods.
 *
 * @module Test/Reverse/Function/WebviewDisposePanelsAndViews
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert panel and view dispose payloads reach their distinct ExtHost dispose methods. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"webview.dispose",

		JSON.stringify({ handle: "panel-1" }),
	);

	await Reverse.Request(
		"webview.resolveView",

		JSON.stringify({ handle: "view-1", viewId: "land.view" }),
	);

	await Reverse.Notification(
		"webview.dispose",

		JSON.stringify({ handle: "view-1", viewId: "land.view" }),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostWebviewPanels.$onDidDisposeWebviewPanel",

			"ExtHostWebviewViews.$resolveWebviewView",

			"ExtHostWebviewViews.$disposeWebviewView",
		],
	);
};
