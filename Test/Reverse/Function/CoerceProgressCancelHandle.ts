/**
 * # Cocoon/Test/Reverse/Function/CoerceProgressCancelHandle.ts: test body proving progress.cancel coerces a stringified numeric handle from Sky.
 *
 * @module Test/Reverse/Function/CoerceProgressCancelHandle
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert progress.cancel coerces stringified numeric handles to numbers. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"progress.cancel",

		JSON.stringify({ handle: "7" }),
	);

	await Reverse.Notification(
		"progress.cancel",

		JSON.stringify({ handle: 8 }),
	);

	expect(RPC.Calls).toEqual([
		{
			Args: [7],

			Method: "$acceptProgressCanceled",

			Shape: "ExtHostProgress",
		},

		{
			Args: [8],

			Method: "$acceptProgressCanceled",

			Shape: "ExtHostProgress",
		},
	]);
};
