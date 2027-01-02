/**
 * # Cocoon/Test/Reverse/Function/WebviewResolveView.ts: test body proving webview.resolveView calls ExtHostWebviewViews.$resolveWebviewView with a cancellation stub.
 *
 * @module Test/Reverse/Function/WebviewResolveView
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert webview.resolveView forwards handle, view id and a cancellation stub and answers null. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	expect(
		await CreateReverse(RPC, ExtHostContext).Request(
			"webview.resolveView",

			JSON.stringify({ handle: "view-1", viewId: "land.view" }),
		),
	).toBe("null");

	expect(RPC.Calls).toHaveLength(1);

	const Call = RPC.Calls[0]!;

	expect(Call.Shape).toBe("ExtHostWebviewViews");

	expect(Call.Method).toBe("$resolveWebviewView");

	expect(Call.Args.slice(0, 4)).toEqual([
		"view-1",

		"land.view",

		"",

		undefined,
	]);

	expect(Call.Args[4]).toBe(CancellationTokenStub);

	expect(Call.Args[4].isCancellationRequested).toBe(false);

	expect(typeof Call.Args[4].onCancellationRequested).toBe("function");
};
