/**
 * # Cocoon/Test/Reverse/Function/RouteWorkspaceFolderDelta.ts: test body proving $deltaWorkSpaceFolders calls ExtHostWorkspace.$acceptWorkspaceData.
 *
 * @module Test/Reverse/Function/RouteWorkspaceFolderDelta
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert $deltaWorkSpaceFolders normalizes workspace folder and configuration URIs. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	await CreateReverse(RPC, ExtHostContext).Notification(
		"$deltaWorkSpaceFolders",

		JSON.stringify({
			added: [{ index: 0, name: "a", uri: "file:///a" }],

			removed: [],

			workspace: {
				configuration: "file:///work/ws.code-workspace",

				folders: [{ index: 0, name: "a", uri: "file:///a" }],

				id: "ws-1",

				isUntitled: false,

				name: "Work",

				transient: false,
			},
		}),
	);

	expect(RPC.Calls).toHaveLength(1);

	const Call = RPC.Calls[0]!;

	expect(Call.Shape).toBe("ExtHostWorkspace");

	expect(Call.Method).toBe("$acceptWorkspaceData");

	expect(Call.Args[1]).toBe(1);

	expect(Call.Args[0].id).toBe("ws-1");

	expect(Call.Args[0].configuration).toEqual({
		authority: "",

		fragment: "",

		path: "/work/ws.code-workspace",

		query: "",

		scheme: "file",
	});

	expect(Call.Args[0].folders[0].uri).toEqual({
		authority: "",

		fragment: "",

		path: "/a",

		query: "",

		scheme: "file",
	});
};
