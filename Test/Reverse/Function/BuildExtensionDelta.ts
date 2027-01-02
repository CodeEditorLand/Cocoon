/**
 * # Cocoon/Test/Reverse/Function/BuildExtensionDelta.ts: test body proving $deltaExtensions builds a vanilla delta and calls ExtHostExtensionService.
 *
 * @module Test/Reverse/Function/BuildExtensionDelta
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert $deltaExtensions normalizes Mountain's delta into vanilla identifiers and activation events. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	expect(
		await CreateReverse(RPC, ExtHostContext).Request(
			"$deltaExtensions",

			JSON.stringify({
				toAdd: [
					{
						activationEvents: ["onStartup"],

						extensionLocation: {
							path: "/ext/alpha",

							scheme: "file",
						},

						identifier: { value: "acme.alpha" },
					},
				],

				toRemove: [
					{ activationEvents: [], identifier: "acme.old" },
				],
			}),
		),
	).toBe("null");

	expect(RPC.Calls).toHaveLength(1);

	const Call = RPC.Calls[0]!;

	expect(Call.Shape).toBe("ExtHostExtensionService");

	expect(Call.Method).toBe("$deltaExtensions");

	const Delta = Call.Args[0];

	expect(Delta.addActivationEvents).toEqual({
		"acme.alpha": ["onStartup"],
	});

	expect(Delta.myToAdd).toEqual([
		{ _lower: "acme.alpha", value: "acme.alpha" },
	]);

	expect(Delta.myToRemove).toEqual([
		{ _lower: "acme.old", value: "acme.old" },
	]);

	expect(Delta.toAdd[0].identifier).toEqual({
		_lower: "acme.alpha",

		value: "acme.alpha",
	});

	expect(Delta.toAdd[0].extensionLocation).toEqual({
		authority: "",

		fragment: "",

		path: "/ext/alpha",

		query: "",

		scheme: "file",
	});

	expect(Delta.toRemove).toHaveLength(1);

	expect(Delta.versionId).toBe(0);
};
