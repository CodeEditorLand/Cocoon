/**
 * # Cocoon/Test/Reverse/Function/DecodeSemanticTokenReplies.ts: test body proving language-feature semantic-token routes decode VSBuffer replies.
 *
 * @module Test/Reverse/Function/DecodeSemanticTokenReplies
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import type Call from "../Interface/Call.js";

import ExtHostContext from "../Value/ExtHostContext.js";

/** Assert semantic-token routes decode VSBuffer replies to full token result DTOs. */
export default async (): Promise<void> => {
	const Calls: Call[] = [];

	const Full = new Uint32Array([5, 1, 3, 11, 22, 33]);

	const Range = new Uint32Array([0, 1, 2, 7, 8]);

	const Reverse = CreateReverse(
		{
			getProxy: () => ({
				$provideDocumentRangeSemanticTokens: async (
					...Args: any[]
				) => {
					Calls.push({
						Args,

						Method: "$provideDocumentRangeSemanticTokens",

						Shape: "ExtHostLanguageFeatures",
					});

					return { buffer: new Uint8Array(Range.buffer) };
				},

				$provideDocumentSemanticTokens: async (...Args: any[]) => {
					Calls.push({
						Args,

						Method: "$provideDocumentSemanticTokens",

						Shape: "ExtHostLanguageFeatures",
					});

					return { buffer: new Uint8Array(Full.buffer) };
				},
			}),
		},

		ExtHostContext,
	);

	const FullResult = await Reverse.Request(
		"$provideDocumentSemanticTokens",

		JSON.stringify([5, { $mid: 1, external: "file:///s.ts" }]),
	);

	expect(JSON.parse(FullResult)).toEqual({
		data: [11, 22, 33],

		id: 5,

		type: "full",
	});

	expect(Calls[0]!.Args[2]).toBe(0);

	expect(Calls[0]!.Args[3]).toBe(CancellationTokenStub);

	const RangeResult = await Reverse.Request(
		"$provideDocumentRangeSemanticTokens",

		JSON.stringify([
			5,

			{ $mid: 1, external: "file:///s.ts" },

			{
				endColumn: 2,

				endLineNumber: 1,

				startColumn: 1,

				startLineNumber: 1,
			},
		]),
	);

	expect(JSON.parse(RangeResult)).toEqual({
		data: [7, 8],

		id: 0,

		type: "full",
	});

	expect(Calls[1]!.Args[2]).toEqual({
		endColumn: 2,

		endLineNumber: 1,

		startColumn: 1,

		startLineNumber: 1,
	});

	expect(Calls[1]!.Args[3]).toBe(CancellationTokenStub);
};
