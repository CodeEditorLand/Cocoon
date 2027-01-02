/**
 * # Cocoon/Test/Reverse/Function/ApplyWorkspaceDeltaToCache.ts: test body proving $deltaWorkSpaceFolders applies a workspace-less delta to the cached workspace.
 *
 * @module Test/Reverse/Function/ApplyWorkspaceDeltaToCache
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert workspace-less deltas apply removals, additions and re-indexing to the cached workspace. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	const Reverse = CreateReverse(RPC, ExtHostContext);

	await Reverse.Notification(
		"$deltaWorkSpaceFolders",

		JSON.stringify({
			added: [],

			removed: [],

			workspace: {
				configuration: null,

				folders: [
					{ index: 0, name: "a", uri: "file:///a" },

					{ index: 1, name: "b", uri: "file:///b" },
				],

				id: "ws-1",

				isUntitled: true,

				name: "Work",

				transient: false,
			},
		}),
	);

	await Reverse.Notification(
		"$deltaWorkSpaceFolders",

		JSON.stringify({
			added: [{ index: 2, name: "c", uri: "file:///c" }],

			removed: [{ index: 0, name: "a", uri: "file:///a" }],
		}),
	);

	expect(RPC.Calls).toHaveLength(2);

	const Data = RPC.Calls[1]!.Args[0];

	expect(Data.id).toBe("ws-1");

	expect(Data.configuration).toBeNull();

	expect(Data.folders.map((Folder: any) => Folder.uri.path)).toEqual([
		"/b",

		"/c",
	]);

	expect(Data.folders.map((Folder: any) => Folder.index)).toEqual([0, 1]);
};
