/**
 * # Cocoon/Test/Reverse/Function/SendNullWorkspace.ts: test body proving $deltaWorkSpaceFolders with workspace null sends null.
 *
 * @module Test/Reverse/Function/SendNullWorkspace
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert $deltaWorkSpaceFolders with a null workspace forwards null. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	await CreateReverse(RPC, ExtHostContext).Notification(
		"$deltaWorkSpaceFolders",

		JSON.stringify({ added: [], removed: [], workspace: null }),
	);

	expect(RPC.Calls).toHaveLength(1);

	expect(RPC.Calls[0]!.Args).toEqual([null, 1]);
};
