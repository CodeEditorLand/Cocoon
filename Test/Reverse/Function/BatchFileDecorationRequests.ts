/**
 * # Cocoon/Test/Reverse/Function/BatchFileDecorationRequests.ts: test body proving language-feature file decoration batches and unwraps the reply.
 *
 * @module Test/Reverse/Function/BatchFileDecorationRequests
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import { MarkRelayedDocumentAdded } from "../../../Source/Protocol/Server/Function/ExtHost/DocumentRelayReadiness.js";

import type Call from "../Interface/Call.js";

import ExtHostContext from "../Value/ExtHostContext.js";

/** Assert file decoration requests batch into one call and unwrap the reply tuple. */
export default async (): Promise<void> => {
	const Calls: Call[] = [];

	MarkRelayedDocumentAdded({ path: "/e.ts", scheme: "file" });

	const Result = await CreateReverse(
		{
			getProxy: () => ({
				$provideDecorations: async (...Args: any[]) => {
					Calls.push({
						Args,

						Method: "$provideDecorations",

						Shape: "ExtHostDecorations",
					});

					return { "0": [true, "tip", "M", "#fff"] };
				},
			}),
		},

		ExtHostContext,
	).Request(
		"$provideFileDecoration",

		JSON.stringify([4, { $mid: 1, external: "file:///e.ts" }]),
	);

	expect(JSON.parse(Result)).toEqual({
		badge: "M",

		color: "#fff",

		propagate: true,

		tooltip: "tip",
	});

	expect(Calls[0]!.Shape).toBe("ExtHostDecorations");

	expect(Calls[0]!.Method).toBe("$provideDecorations");

	expect(Calls[0]!.Args).toEqual([
		4,

		[
			{
				id: "0",

				uri: {
					authority: "",

					fragment: "",

					path: "/e.ts",

					query: "",

					scheme: "file",
				},
			},
		],

		CancellationTokenStub,
	]);
};
