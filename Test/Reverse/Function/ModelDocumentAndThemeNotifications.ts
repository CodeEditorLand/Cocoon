/**
 * # Cocoon/Test/Reverse/Function/ModelDocumentAndThemeNotifications.ts: test body proving model, document, file-operation and theme notifications reach their proxies.
 *
 * @module Test/Reverse/Function/ModelDocumentAndThemeNotifications
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert model, document, save participant, file-operation and theme notifications reach their proxies. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"$acceptModelAdded",

		JSON.stringify([
			{
				encoding: "utf8",
				eol: "\n",
				isDirty: false,
				languageId: "typescript",
				lines: ["const a = 1;", "const b = 2;"],
				uri: "file:///a.ts",
				version: 1,
			},
		]),
	);

	await Reverse.Notification(
		"$acceptModelChanged",

		JSON.stringify([
			{ $mid: 1, external: "file:///a.ts" },

			{
				changes: [
					{
						range: {
							endColumn: 1,
							endLineNumber: 1,
							startColumn: 1,
							startLineNumber: 1,
						},
						rangeLength: 0,
						rangeOffset: 0,
						text: "x",
					},
				],
				isDirty: true,
				versionId: 2,
			},
		]),
	);

	await Reverse.Notification(
		"$acceptModelChanged",

		JSON.stringify([
			{ $mid: 1, external: "file:///a.ts" },

			{
				changes: [],
				content: "one\ntwo",
				isDirty: false,
				versionId: 3,
			},
		]),
	);

	await Reverse.Notification(
		"$acceptModelSaved",

		JSON.stringify({ uri: "file:///a.ts" }),
	);

	await Reverse.Notification(
		"document.willSave",

		JSON.stringify({ reason: 1, uri: "file:///a.ts" }),
	);

	await Reverse.Notification(
		"$acceptDidCreateFiles",

		JSON.stringify({ files: [{ uri: "file:///new.ts" }] }),
	);

	await Reverse.Notification(
		"$acceptDidDeleteFiles",

		JSON.stringify({ files: [{ uri: "file:///old.ts" }] }),
	);

	await Reverse.Notification(
		"$acceptDidRenameFiles",

		JSON.stringify({
			files: [{ newUri: "file:///b.ts", oldUri: "file:///a.ts" }],
		}),
	);

	await Reverse.Notification(
		"$onDidReceiveMessage",

		JSON.stringify(["panel-1", { type: "ready" }]),
	);

	await Reverse.Notification(
		"$acceptActiveColorTheme",

		JSON.stringify({ id: "hc-light", kind: 4 }),
	);

	await Reverse.Notification(
		"$acceptModelRemoved",

		JSON.stringify([{ $mid: 1, external: "file:///a.ts" }]),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		[
			"ExtHostDocumentsAndEditors.$acceptDocumentsAndEditorsDelta",

			"ExtHostDocuments.$acceptModelChanged",

			"ExtHostDocuments.$acceptModelChanged",

			"ExtHostDocuments.$acceptModelSaved",

			"ExtHostDocumentSaveParticipant.$participateInSave",

			"ExtHostFileSystemEventService.$onDidRunFileOperation",

			"ExtHostFileSystemEventService.$onDidRunFileOperation",

			"ExtHostFileSystemEventService.$onDidRunFileOperation",

			"ExtHostWebviews.$onMessage",

			"ExtHostTheming.$onColorThemeChange",

			"ExtHostDocumentsAndEditors.$acceptDocumentsAndEditorsDelta",
		],
	);

	const Added = RPC.Calls[0]!.Args[0].addedDocuments[0];

	expect(Added.uri).toEqual({
		authority: "",
		fragment: "",
		path: "/a.ts",
		query: "",
		scheme: "file",
	});

	expect(Added.lines).toEqual(["const a = 1;", "const b = 2;"]);

	expect(Added.EOL).toBe("\n");

	expect(Added.versionId).toBe(1);

	expect(Added.languageId).toBe("typescript");

	const Delta = RPC.Calls[1]!.Args;

	expect(Delta[0].path).toBe("/a.ts");

	expect(Delta[1].versionId).toBe(2);

	expect(Delta[1].changes).toHaveLength(1);

	expect(Delta[2]).toBe(true);

	const Replaced = RPC.Calls[2]!.Args;

	expect(Replaced[1].changes).toEqual([
		{
			range: {
				// The mirrored last line is "const b = 2;" (12 chars);
				// VS Code's exclusive end position is length + 1 = column 13.
				endColumn: 13,
				endLineNumber: 2,
				startColumn: 1,
				startLineNumber: 1,
			},
			rangeLength: 0,
			rangeOffset: 0,
			text: "one\ntwo",
		},
	]);

	expect(Replaced[2]).toBe(false);

	expect(RPC.Calls[3]!.Args[0].path).toBe("/a.ts");

	expect(RPC.Calls[4]!.Args[0].path).toBe("/a.ts");

	expect(RPC.Calls[4]!.Args[1]).toBe(1);

	expect(RPC.Calls[5]!.Args[0]).toBe(0);

	expect(RPC.Calls[5]!.Args[1]).toEqual([
		{
			target: {
				authority: "",
				fragment: "",
				path: "/new.ts",
				query: "",
				scheme: "file",
			},
		},
	]);

	expect(RPC.Calls[6]!.Args[0]).toBe(1);

	expect(RPC.Calls[7]!.Args[0]).toBe(2);

	expect(RPC.Calls[7]!.Args[1][0].source.path).toBe("/a.ts");

	expect(RPC.Calls[7]!.Args[1][0].target.path).toBe("/b.ts");

	expect(RPC.Calls[8]!.Args).toEqual([
		"panel-1",

		'{"type":"ready"}',

		{ value: [] },
	]);

	expect(RPC.Calls[9]!.Args).toEqual(["hcLight"]);

	expect(RPC.Calls[10]!.Args[0].removedDocuments[0].path).toBe("/a.ts");
};
