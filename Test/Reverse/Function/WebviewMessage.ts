/**
 * # Cocoon/Test/Reverse/Function/WebviewMessage.ts: test body proving webview.message serializes the message and calls ExtHostWebviews.$onMessage.
 *
 * @module Test/Reverse/Function/WebviewMessage
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert panel and view messages serialize to JSON and reach ExtHostWebviews.$onMessage. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"webview.message",

		JSON.stringify({
			handle: "panel-1",

			message: { type: "ready", value: 3 },
		}),
	);

	await Reverse.Notification(
		"webview.message",

		JSON.stringify({
			handle: "view-1",

			message: "hello",

			viewId: "land.view",
		}),
	);

	expect(RPC.Calls).toEqual([
		{
			Args: ["panel-1", '{"type":"ready","value":3}', { value: [] }],

			Method: "$onMessage",

			Shape: "ExtHostWebviews",
		},

		{
			Args: ["view-1", '"hello"', { value: [] }],

			Method: "$onMessage",

			Shape: "ExtHostWebviews",
		},
	]);
};
