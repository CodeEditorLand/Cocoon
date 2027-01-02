/**
 * # Cocoon/Test/Reverse/Function/CustomEditorShims.ts: test body proving custom-editor legacy shims map to ExtHostCustomEditors.$onSave and $resolveCustomEditor.
 *
 * @module Test/Reverse/Function/CustomEditorShims
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert legacy custom-editor shims normalize resources and reach $onSave and $resolveCustomEditor. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	const Resource = {
		authority: "",

		fragment: "",

		path: "/a.txt",

		query: "",

		scheme: "file",
	};

	expect(
		await Reverse.Request(
			"ExtHostCustomEditors$onSaveCustomDocument",

			JSON.stringify([
				{
					resource: { external: "file:///a.txt" },

					viewType: "land.editor",
				},

				0,
			]),
		),
	).toBe("null");

	await Reverse.Notification(
		"ExtHostCustomEditors$resolveCustomEditor",

		JSON.stringify([
			{ external: "file:///a.txt" },

			"land.editor",

			"panel-3",
		]),
	);

	expect(RPC.Calls[0]!.Shape).toBe("ExtHostCustomEditors");

	expect(RPC.Calls[0]!.Method).toBe("$onSave");

	expect(RPC.Calls[0]!.Args.slice(0, 2)).toEqual([
		Resource,

		"land.editor",
	]);

	expect(RPC.Calls[0]!.Args[2]).toBe(CancellationTokenStub);

	expect(RPC.Calls[1]!.Shape).toBe("ExtHostCustomEditors");

	expect(RPC.Calls[1]!.Method).toBe("$resolveCustomEditor");

	expect(RPC.Calls[1]!.Args.slice(0, 5)).toEqual([
		Resource,

		"panel-3",

		"land.editor",

		{
			active: false,

			contentOptions: {},

			options: {},

			title: "",
		},

		0,
	]);

	expect(RPC.Calls[1]!.Args[5]).toBe(CancellationTokenStub);
};
