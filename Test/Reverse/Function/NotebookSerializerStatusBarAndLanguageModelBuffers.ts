/**
 * # Cocoon/Test/Reverse/Function/NotebookSerializerStatusBarAndLanguageModelBuffers.ts: test body proving notebook serializer, status bar and LM buffer routes reach their proxies.
 *
 * @module Test/Reverse/Function/NotebookSerializerStatusBarAndLanguageModelBuffers
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

import FileURI from "./FileURI.js";

/** Assert notebook serializer, status-bar and language-model buffer routes reach their proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"notebook.releaseNotebookCellStatusBarItems",

		JSON.stringify(["cache-1"]),
	);

	await Reverse.Notification(
		"ExtHostNotebook$releaseNotebookCellStatusBarItems",

		JSON.stringify({ cacheId: "cache-2" }),
	);

	await Reverse.Request(
		"ExtHostNotebook$provideNotebookCellStatusBarItems",

		JSON.stringify([5, { $mid: 1, external: "file:///n.ipynb" }, 2]),
	);

	await Reverse.Request(
		"notebook.provideNotebookCellStatusBarItems",

		JSON.stringify({
			handle: 6,
			index: 1,
			uri: "file:///m.ipynb",
		}),
	);

	await Reverse.Request(
		"ExtHostNotebook$dataToNotebook",

		JSON.stringify([7, { buffer: "aGk=" }]),
	);

	await Reverse.Request(
		"notebook.notebookToData",

		JSON.stringify([
			8,

			{
				cells: [
					{
						outputs: [
							{
								items: [
									{
										mime: "text/plain",
										valueBytes: "aGk=",
									},
								],
							},
						],
					},
				],
			},
		]),
	);

	await Reverse.Notification(
		"$acceptDocumentAndEditorsDelta",

		JSON.stringify({
			addedDocuments: [
				{
					cells: [],
					metadata: {},
					uri: {},
					versionId: 1,
					viewType: "x",
				},
			],
		}),
	);

	await Reverse.Request(
		"ExtHostChatProvider$startChatRequest",

		JSON.stringify([
			"gpt",

			3,

			"ext",

			[
				{
					data: { buffer: "aGk=" },
					mimeType: "text/plain",
					type: "data",
				},
			],

			{ temperature: 0.2 },
		]),
	);

	await Reverse.Notification(
		"ExtHostChatProvider$acceptResponsePart",

		JSON.stringify([
			3,

			[
				{
					data: { buffer: "aGk=" },
					mimeType: "text/plain",
					type: "data",
				},
			],
		]),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostNotebook.$releaseNotebookCellStatusBarItems",

			"ExtHostNotebook.$releaseNotebookCellStatusBarItems",

			"ExtHostNotebook.$provideNotebookCellStatusBarItems",

			"ExtHostNotebook.$provideNotebookCellStatusBarItems",

			"ExtHostNotebook.$dataToNotebook",

			"ExtHostNotebook.$notebookToData",

			"ExtHostNotebook.$acceptDocumentAndEditorsDelta",

			"ExtHostChatProvider.$startChatRequest",

			"ExtHostChatProvider.$acceptResponsePart",
		],
	);

	expect(RPC.Calls[0]!.Args).toEqual(["cache-1"]);

	expect(RPC.Calls[1]!.Args).toEqual(["cache-2"]);

	expect(RPC.Calls[2]!.Args).toEqual([
		5,

		FileURI("/n.ipynb"),

		2,

		CancellationTokenStub,
	]);

	expect(RPC.Calls[3]!.Args).toEqual([
		6,

		FileURI("/m.ipynb"),

		1,

		CancellationTokenStub,
	]);

	expect(RPC.Calls[4]!.Args[0]).toBe(7);

	expect(RPC.Calls[4]!.Args[1]).toBeDefined();

	expect(RPC.Calls[4]!.Args[1].buffer).toBeInstanceOf(Uint8Array);

	expect(RPC.Calls[4]!.Args[2]).toBe(CancellationTokenStub);

	expect(RPC.Calls[5]!.Args[0]).toBe(8);

	expect(RPC.Calls[5]!.Args[1]).toBeDefined();

	expect(
		RPC.Calls[5]!.Args[1].value.cells[0].outputs[0].items[0].valueBytes
			.buffer,
	).toBeInstanceOf(Uint8Array);

	expect(RPC.Calls[5]!.Args[2]).toBe(CancellationTokenStub);

	expect(RPC.Calls[6]!.Args[0]).toBeDefined();

	expect(RPC.Calls[7]!.Args[0]).toBe("gpt");

	expect(RPC.Calls[7]!.Args[1]).toBe(3);

	expect(RPC.Calls[7]!.Args[2]).toBe("ext");

	expect(RPC.Calls[7]!.Args[3]).toBeDefined();

	expect(RPC.Calls[7]!.Args[3].value[0].data.buffer).toBeInstanceOf(
		Uint8Array,
	);

	expect(RPC.Calls[7]!.Args[4]).toEqual({ temperature: 0.2 });

	expect(RPC.Calls[7]!.Args[5]).toBe(CancellationTokenStub);

	expect(RPC.Calls[8]!.Args[0]).toBe(3);

	expect(RPC.Calls[8]!.Args[1]).toBeDefined();

	expect(RPC.Calls[8]!.Args[1].value[0].data.buffer).toBeInstanceOf(
		Uint8Array,
	);
};
