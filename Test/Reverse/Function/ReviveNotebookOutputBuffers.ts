/**
 * # Cocoon/Test/Reverse/Function/ReviveNotebookOutputBuffers.ts: test body proving notebook document changes revive output buffers and forward metadata.
 *
 * @module Test/Reverse/Function/ReviveNotebookOutputBuffers
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert notebook document changes revive kind 8/9 output buffers and forward metadata. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	await CreateReverse(RPC, ExtHostContext).Notification(
		"ExtHostNotebookDocuments$acceptModelChanged",

		JSON.stringify([
			{ $mid: 1, external: "file:///nb.ipynb" },

			{
				value: {
					rawEvents: [
						{
							kind: 8,
							outputs: [
								{
									items: [
										{
											mime: "text/plain",
											value: "aGk=",
										},
									],
								},
							],
						},
						{
							kind: 9,
							outputItems: [
								{
									mime: "text/plain",
									value: "aGk=",
								},
							],
						},
						{ cell: { handle: 1 }, kind: 1 },
					],
					versionId: 7,
				},
			},

			true,

			{ metadata: { id: "m" } },
		]),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		["ExtHostNotebookDocuments.$acceptModelChanged"],
	);

	const Call = RPC.Calls[0]!;

	expect(Call.Args[0]).toEqual({
		authority: "",

		fragment: "",

		path: "/nb.ipynb",

		query: "",

		scheme: "file",
	});

	expect(Call.Args[1].value.rawEvents).toHaveLength(3);

	expect(Call.Args[1].value.versionId).toBe(7);

	const Kind8 = Call.Args[1].value.rawEvents[0];

	expect(Kind8.outputs[0].items[0].valueBytes.buffer).toBeInstanceOf(
		Uint8Array,
	);

	expect(Kind8.outputs[0].items[0].value).toBeUndefined();

	expect(
		Call.Args[1].value.rawEvents[1].outputItems[0].valueBytes.buffer,
	).toBeInstanceOf(Uint8Array);

	expect(Call.Args[1].value.rawEvents[2]).toEqual({
		cell: { handle: 1 },

		kind: 1,
	});

	expect(Call.Args[2]).toBe(true);

	expect(Call.Args[3]).toEqual({ metadata: { id: "m" } });
};
