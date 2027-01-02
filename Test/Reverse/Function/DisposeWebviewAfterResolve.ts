/**
 * # Cocoon/Test/Reverse/Function/DisposeWebviewAfterResolve.ts: test body proving webview.dispose before resolve disposes after resolve.
 *
 * @module Test/Reverse/Function/DisposeWebviewAfterResolve
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert a dispose arriving before resolve is applied immediately after resolve. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"webview.dispose",

		JSON.stringify({ handle: "view-1", viewId: "land.view" }),
	);

	expect(RPC.Calls).toEqual([]);

	await Reverse.Request(
		"webview.resolveView",

		JSON.stringify({ handle: "view-1", viewId: "land.view" }),
	);

	expect(RPC.Calls.map((Call) => Call.Method)).toEqual([
		"$resolveWebviewView",

		"$disposeWebviewView",
	]);
};
