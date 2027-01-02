/**
 * # Cocoon/Test/Reverse/Function/ActivateByEvent.ts: test body proving $activateByEvent calls ExtHostExtensionService.$activateByEvent.
 *
 * @module Test/Reverse/Function/ActivateByEvent
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import gRPCStatus from "../../../Source/Protocol/Server/Value/gRPCStatus.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert $activateByEvent forwards activation events and kinds and rejects a missing event. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	expect(
		await Reverse.Request(
			"$activateByEvent",

			JSON.stringify({ activationEvent: "onCommand:foo.bar" }),
		),
	).toBe("null");

	await Reverse.Request(
		"$activateByEvent",

		JSON.stringify({
			activationEvent: "onStartupFinished",

			activationKind: 1,
		}),
	);

	expect(RPC.Calls).toEqual([
		{
			Args: ["onCommand:foo.bar", 0],

			Method: "$activateByEvent",

			Shape: "ExtHostExtensionService",
		},

		{
			Args: ["onStartupFinished", 1],

			Method: "$activateByEvent",

			Shape: "ExtHostExtensionService",
		},
	]);

	await expect(
		Reverse.Request("$activateByEvent", JSON.stringify({})),
	).rejects.toMatchObject({
		Status: gRPCStatus.InvalidArgument,

		message: "Cocoon:Reverse:MissingActivationEvent:$activateByEvent",
	});
};
