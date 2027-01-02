/**
 * # Cocoon/Test/Reverse/Function/RouteNotebookWillSave.ts: test body proving document.willSave routes notebook payloads to the notebook save participant.
 *
 * @module Test/Reverse/Function/RouteNotebookWillSave
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import CancellationTokenStub from "../../../Source/Protocol/Reverse/Core/Value/CancellationTokenStub.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert document.willSave routes notebook payloads to the notebook save participant. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"document.willSave",

		JSON.stringify({
			notebook: true,

			reason: 1,

			uri: {
				authority: "",

				external: "file:///work/a.ipynb",

				fsPath: "/work/a.ipynb",

				path: "/work/a.ipynb",

				scheme: "file",
			},
		}),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		["ExtHostNotebookDocumentSaveParticipant.$participateInSave"],
	);

	expect(RPC.Calls[0]!.Args[0].path).toBe("/work/a.ipynb");

	expect(RPC.Calls[0]!.Args[1]).toBe(1);

	expect(RPC.Calls[0]!.Args[2]).toBe(CancellationTokenStub);

	RPC.Calls.length = 0;

	await Reverse.Notification(
		"document.willSave",

		JSON.stringify({
			reason: 1,

			uri: {
				authority: "",

				external: "file:///work/a.ts",

				fsPath: "/work/a.ts",

				path: "/work/a.ts",

				scheme: "file",
			},
		}),
	);

	expect(RPC.Calls.map((Call) => `${Call.Shape}.${Call.Method}`)).toEqual(
		["ExtHostDocumentSaveParticipant.$participateInSave"],
	);

	expect(RPC.Calls[0]!.Args[0].path).toBe("/work/a.ts");

	expect(RPC.Calls[0]!.Args).toHaveLength(2);
};
