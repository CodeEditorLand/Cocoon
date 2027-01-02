/**
 * # Cocoon/Test/Reverse/Function/RebuildLanguageFeatureArguments.ts: test body proving language-feature routes rebuild Mountain argument arrays from tagged payloads.
 *
 * @module Test/Reverse/Function/RebuildLanguageFeatureArguments
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import { MarkRelayedDocumentAdded } from "../../../Source/Protocol/Server/Function/ExtHost/DocumentRelayReadiness.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

import FileURI from "./FileURI.js";

/** Assert language-feature routes rebuild URI, position and cancellation arguments. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	for (const Path of [
		"/a.ts",

		"/b.ts",

		"/c.ts",

		"/d.ts",

		"/f.ts",

		"/g.ts",

		"/h.ts",

		"/i.ts",
	]) {
		MarkRelayedDocumentAdded({ path: Path, scheme: "file" });
	}

	expect(
		await Reverse.Request(
			"$provideHover",

			JSON.stringify([
				5,

				{ $mid: 1, external: "file:///a.ts" },

				{ column: 3, lineNumber: 2 },
			]),
		),
	).toBe("null");

	await Reverse.Request(
		"$provideDocumentColors",

		JSON.stringify([7, { $mid: 1, external: "file:///b.ts" }]),
	);

	await Reverse.Request(
		"$provideCodeActions",

		JSON.stringify([
			3,

			{ $mid: 1, external: "file:///c.ts" },

			{
				endColumn: 5,

				endLineNumber: 2,

				startColumn: 1,

				startLineNumber: 2,
			},

			{ diagnostics: [] },
		]),
	);

	await Reverse.Request(
		"$prepareCallHierarchyItems",

		JSON.stringify([
			9,

			{ $mid: 1, external: "file:///d.ts" },

			{ Character: 4, Line: 2 },
		]),
	);

	await Reverse.Request(
		"$provideFoldingRanges",

		JSON.stringify([4, { $mid: 1, external: "file:///f.ts" }]),
	);

	await Reverse.Request(
		"$provideInlineCompletions",

		JSON.stringify([
			6,

			{ $mid: 1, external: "file:///g.ts" },

			{ character: 2, line: 1 },

			{ triggerKind: 1 },
		]),
	);

	await Reverse.Request(
		"$prepareCallHierarchy",

		JSON.stringify([
			10,

			{ $mid: 1, external: "file:///h.ts" },

			{ column: 5, lineNumber: 3 },
		]),
	);

	await Reverse.Request(
		"$prepareTypeHierarchy",

		JSON.stringify([
			11,

			{ $mid: 1, external: "file:///i.ts" },

			{ column: 6, lineNumber: 4 },
		]),
	);

	const Calls = RPC.Calls;

	expect(Calls[0]!.Shape).toBe("ExtHostLanguageFeatures");

	expect(Calls[0]!.Method).toBe("$provideHover");

	expect(Calls[0]!.Args.slice(0, 3)).toEqual([
		5,

		FileURI("/a.ts"),

		{ column: 3, lineNumber: 2 },
	]);

	expect(Calls[0]!.Args[3]).toBeUndefined();

	expect(Calls[0]!.Args[4]).toBe(CancellationTokenStub);

	expect(Calls[1]!.Method).toBe("$provideDocumentColors");

	expect(Calls[1]!.Args).toEqual([
		7,

		FileURI("/b.ts"),

		CancellationTokenStub,
	]);

	expect(Calls[2]!.Method).toBe("$provideCodeActions");

	expect(Calls[2]!.Args.slice(0, 4)).toEqual([
		3,

		FileURI("/c.ts"),

		{
			endColumn: 5,

			endLineNumber: 2,

			startColumn: 1,

			startLineNumber: 2,
		},

		{ diagnostics: [] },
	]);

	expect(Calls[2]!.Args[4]).toBe(CancellationTokenStub);

	expect(Calls[3]!.Shape).toBe("ExtHostLanguageFeatures");

	expect(Calls[3]!.Method).toBe("$prepareCallHierarchy");

	expect(Calls[3]!.Args).toEqual([
		9,

		FileURI("/d.ts"),

		{ column: 4, lineNumber: 2 },

		CancellationTokenStub,
	]);

	expect(Calls[4]!.Method).toBe("$provideFoldingRanges");

	expect(Calls[4]!.Args).toEqual([
		4,

		FileURI("/f.ts"),

		{},

		CancellationTokenStub,
	]);

	expect(Calls[5]!.Method).toBe("$provideInlineCompletions");

	expect(Calls[5]!.Args.slice(0, 4)).toEqual([
		6,

		FileURI("/g.ts"),

		{ column: 2, lineNumber: 1 },

		{ triggerKind: 1 },
	]);

	expect(Calls[5]!.Args[4]).toBe(CancellationTokenStub);

	expect(Calls[6]!.Shape).toBe("ExtHostLanguageFeatures");

	expect(Calls[6]!.Method).toBe("$prepareCallHierarchy");

	expect(Calls[6]!.Args).toEqual([
		10,

		FileURI("/h.ts"),

		{ column: 5, lineNumber: 3 },

		CancellationTokenStub,
	]);

	expect(Calls[7]!.Method).toBe("$prepareTypeHierarchy");

	expect(Calls[7]!.Args).toEqual([
		11,

		FileURI("/i.ts"),

		{ column: 6, lineNumber: 4 },

		CancellationTokenStub,
	]);
};
