/**
 * # Cocoon/Test/Reverse/Function/ActivateWithReason.ts: test body proving $activate calls ExtHostExtensionService.$activate with a normalized reason.
 *
 * @module Test/Reverse/Function/ActivateWithReason
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert $activate normalizes the extension id and reason and rejects a missing id. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	expect(
		await Reverse.Request(
			"$activate",

			JSON.stringify({
				extensionId: "publisher.ext",

				reason: {
					activationEvent: "onStartupFinished",

					startup: true,
				},
			}),
		),
	).toBe("null");

	await Reverse.Request("$activate", JSON.stringify("publisher.ext"));

	expect(RPC.Calls).toEqual([
		{
			Args: [
				"publisher.ext",

				{
					activationEvent: "onStartupFinished",

					extensionId: { value: "publisher.ext" },

					startup: true,
				},
			],

			Method: "$activate",

			Shape: "ExtHostExtensionService",
		},

		{
			Args: [
				"publisher.ext",

				{
					activationEvent: "*",

					extensionId: { value: "publisher.ext" },

					startup: false,
				},
			],

			Method: "$activate",

			Shape: "ExtHostExtensionService",
		},
	]);

	await expect(
		Reverse.Request("$activate", JSON.stringify({})),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingExtensionID:$activate",
	});
};
