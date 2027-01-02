/**
 * # Cocoon/Test/Reverse/Function/ReviveNotebookModelChangeOutputs.ts: test body proving notebook ModelChange outputs revive valueBytes and forward metadata.
 *
 * @module Test/Reverse/Function/ReviveNotebookModelChangeOutputs
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert kind-1 ModelChange outputs revive valueBytes and forward metadata. */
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
							changes: [
								[
									0,
									0,
									[
										{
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
									],
								],
							],
							kind: 1,
						},
						{ changes: [[0, 1]], kind: 2 },
					],
					versionId: 9,
				},
			},

			true,

			{ metadata: { id: "m15" } },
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

	expect(Call.Args[1].value.versionId).toBe(9);

	const Kind1 = Call.Args[1].value.rawEvents[0];

	expect(Kind1.kind).toBe(1);

	const Cell = Kind1.changes[0][2][0];

	expect(Cell.outputs[0].items[0].valueBytes.buffer).toBeInstanceOf(
		Uint8Array,
	);

	expect(Cell.outputs[0].items[0].value).toBeUndefined();

	expect(Call.Args[1].value.rawEvents[1]).toEqual({
		changes: [[0, 1]],

		kind: 2,
	});

	expect(Call.Args[2]).toBe(true);

	expect(Call.Args[3]).toEqual({ metadata: { id: "m15" } });
};
