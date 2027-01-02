/**
 * # Cocoon/Test/Relay/Function/RelayParameters.ts: test body proving `RelayParameters` normalizes positional arguments for Mountain.
 *
 * @module Test/Relay/Function/RelayParameters
 */

import { expect } from "vitest";

import RelayParameters from "../../../Source/Protocol/Relay/Function/Method/RelayParameters.js";

/** Assert every Mountain payload normalization plus positional pass-through cases. */
export default (): void => {
	expect(RelayParameters("$readFile", ["file:///a"])).toEqual({
		path: "file:///a",

		uri: "file:///a",
	});

	expect(
		RelayParameters("$writeFile", ["file:///a", [1, 2]]),
	).toEqual({
		content: [1, 2],

		path: "file:///a",

		uri: "file:///a",
	});

	expect(RelayParameters("$stat", ["file:///a"])).toEqual({
		path: "file:///a",

		uri: "file:///a",
	});

	expect(RelayParameters("$readdir", ["file:///a"])).toEqual({
		path: "file:///a",

		uri: "file:///a",
	});

	expect(RelayParameters("$mkdir", ["file:///a"])).toEqual({
		path: "file:///a",

		uri: "file:///a",
	});

	expect(RelayParameters("$delete", ["file:///a"])).toEqual({
		path: "file:///a",

		uri: "file:///a",
	});

	expect(
		RelayParameters("$rename", ["file:///a", "file:///b"]),
	).toEqual({ from: "file:///a", to: "file:///b" });

	expect(
		RelayParameters("$copy", ["file:///a", "file:///b"]),
	).toEqual({
		from: "file:///a",
		to: "file:///b",
	});

	expect(RelayParameters("$registerCommand", ["land.x"])).toEqual({
		id: "land.x",
	});

	expect(RelayParameters("$unregisterCommand", ["land.x"])).toEqual(
		{
			commandId: "land.x",

			id: "land.x",
		},
	);

	expect(RelayParameters("$getCommands", [])).toEqual({});

	expect(
		RelayParameters("$showMessage", [
			2,

			"hello",

			{ modal: true },

			["land.a"],
		]),
	).toEqual({
		commands: ["land.a"],

		message: "hello",

		options: { modal: true },

		severity: 2,
	});

	expect(
		RelayParameters("$tryShowTextDocument", [
			"file:///a",

			{ preserveFocus: true, viewColumn: 2 },
		]),
	).toEqual({
		options: { preserveFocus: true, viewColumn: 2 },

		preserveFocus: true,

		uri: "file:///a",

		viewColumn: 2,
	});

	expect(
		RelayParameters("$showTextDocument", [
			"file:///a",

			{
				pinned: true,

				position: 0,

				selection: { end: 2, start: 1 },
			},
		]),
	).toEqual({
		options: {
			pinned: true,

			position: 0,

			selection: { end: 2, start: 1 },
		},

		pinned: true,

		position: 0,

		preserveFocus: false,

		selection: { end: 2, start: 1 },

		uri: "file:///a",

		viewColumn: 1,
	});

	expect(
		RelayParameters("$showTextDocument", [
			"file:///b",

			{ position: 1 },
		]),
	).toEqual({
		options: { position: 1 },

		position: 1,

		preserveFocus: false,

		uri: "file:///b",

		viewColumn: 2,
	});

	expect(
		RelayParameters("$showTextDocument", [
			"file:///c",

			{ position: -2 },
		]),
	).toEqual({
		options: { position: -2 },

		position: -2,

		preserveFocus: false,

		uri: "file:///c",

		viewColumn: -2,
	});

	expect(
		RelayParameters("$showTextDocument", [
			"file:///d",

			{ position: -1 },
		]),
	).toEqual({
		options: { position: -1 },

		position: -1,

		preserveFocus: false,

		uri: "file:///d",

		viewColumn: null,
	});

	expect(
		RelayParameters("$showTextDocument", [
			"file:///e",

			{ position: 2 },

			true,
		]),
	).toEqual({
		options: { position: 2 },

		position: 2,

		preserveFocus: true,

		uri: "file:///e",

		viewColumn: 3,
	});

	expect(
		RelayParameters("$startFileSearch", [
			"**/*.ts",

			null,

			"**/node_modules/**",

			10,
		]),
	).toEqual({
		exclude: "**/node_modules/**",

		folder: null,

		include: "**/*.ts",

		maxResults: 10,
	});

	expect(
		RelayParameters("$startTextSearch", [
			{ pattern: "x" },

			null,

			{ isRegExp: false },
		]),
	).toEqual({
		folder: null,

		options: { isRegExp: false },

		pattern: { pattern: "x" },
	});

	expect(RelayParameters("$saveAll", [true])).toEqual({
		includeUntitled: true,
	});

	expect(
		RelayParameters("$showOpenDialog", [{ title: "open" }]),
	).toEqual([{ title: "open" }]);

	expect(
		RelayParameters("$executeCommand", ["id", ["arg"]]),
	).toEqual(["id", ["arg"]]);

	expect(
		RelayParameters("$registerSourceControl", ["id", "label"]),
	).toEqual(["id", "label"]);
};
