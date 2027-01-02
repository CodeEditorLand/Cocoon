/**
 * # Cocoon/Test/Reverse/Function/TreeDragAndDrop.ts: test body proving tree.handleDrag, tree.handleDrop and tree.releaseDragOperation call ExtHostTreeViews.
 *
 * @module Test/Reverse/Function/TreeDragAndDrop
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert tree drag, drop and release routes forward payloads and cancellation stubs. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	expect(
		await Reverse.Request(
			"tree.handleDrag",

			JSON.stringify({
				operationUUID: "op-1",

				sourceTreeItemHandles: ["a", "b"],

				sourceViewId: "view-1",
			}),
		),
	).toBe("null");

	expect(
		await Reverse.Request(
			"tree.handleDrop",

			JSON.stringify({
				destinationViewId: "view-2",

				operationUUID: "op-1",

				requestId: 5,

				sourceTreeItemHandles: ["a"],

				sourceViewId: "view-1",

				targetHandle: "t-1",

				treeDataTransfer: { items: [] },
			}),
		),
	).toBe("null");

	await Reverse.Notification(
		"tree.releaseDragOperation",

		JSON.stringify({ operationUUID: "op-1" }),
	);

	expect(RPC.Calls[0]!.Shape).toBe("ExtHostTreeViews");

	expect(RPC.Calls[0]!.Method).toBe("$handleDrag");

	expect(RPC.Calls[0]!.Args.slice(0, 3)).toEqual([
		"view-1",

		["a", "b"],

		"op-1",
	]);

	expect(RPC.Calls[0]!.Args[3]).toBe(CancellationTokenStub);

	expect(RPC.Calls[1]!.Shape).toBe("ExtHostTreeViews");

	expect(RPC.Calls[1]!.Method).toBe("$handleDrop");

	expect(RPC.Calls[1]!.Args.slice(0, 4)).toEqual([
		"view-2",

		5,

		{ items: [] },

		"t-1",
	]);

	expect(RPC.Calls[1]!.Args[4]).toBe(CancellationTokenStub);

	expect(RPC.Calls[1]!.Args.slice(5)).toEqual(["op-1", "view-1", ["a"]]);

	expect(RPC.Calls[2]!.Shape).toBe("ExtHostTreeViews");

	expect(RPC.Calls[2]!.Method).toBe("$releaseDragOperation");

	expect(RPC.Calls[2]!.Args).toEqual(["op-1"]);
};
