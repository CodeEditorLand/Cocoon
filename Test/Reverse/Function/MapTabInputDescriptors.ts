/**
 * # Cocoon/Test/Reverse/Function/MapTabInputDescriptors.ts: test body proving Sky tab input descriptors map to vanilla TabInputKind DTOs.
 *
 * @module Test/Reverse/Function/MapTabInputDescriptors
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

import FakeRPC from "./FakeRPC.js";

/** Assert Sky tab input descriptors map to vanilla TabInputKind DTOs. */
export default async (): Promise<void> => {
	const RPC = FakeRPC();

	await CreateReverse(RPC, ExtHostContext).Notification(
		"$acceptTabsChanged",

		JSON.stringify({
			groups: [
				{
					groupId: "g1",

					isActive: true,

					tabs: [
						{
							id: "g1~diff",

							input: {
								kind: 2,

								modified: "file:///b.ts",

								original: "file:///a.ts",
							},

							isActive: true,

							isDirty: false,

							isPinned: false,

							isPreview: false,

							label: "a.ts <-> b.ts",

							uri: "file:///b.ts",
						},

						{
							id: "g1~terminal",

							input: { kind: 8 },

							isActive: false,

							isDirty: false,

							isPinned: false,

							isPreview: false,

							label: "Terminal",

							uri: "",
						},

						{
							id: "g1~unknown",

							input: { kind: 0 },

							isActive: false,

							isDirty: false,

							isPinned: false,

							isPreview: false,

							label: "Unknown",

							uri: "file:///u.ts",
						},

						{
							id: "g1~legacy",

							isActive: false,

							isDirty: false,

							isPinned: false,

							isPreview: false,

							label: "Legacy",

							uri: "file:///legacy.ts",
						},
					],

					viewColumn: 0,
				},
			],
		}),
	);

	expect(RPC.Calls).toHaveLength(1);

	expect(RPC.Calls[0]!.Shape).toBe("ExtHostEditorTabs");

	expect(RPC.Calls[0]!.Method).toBe("$acceptEditorTabModel");

	const DTOs = RPC.Calls[0]!.Args[0][0].tabs;

	expect(DTOs[0].input).toEqual({
		kind: 2,

		modified: {
			authority: "",

			fragment: "",

			path: "/b.ts",

			query: "",

			scheme: "file",
		},

		original: {
			authority: "",

			fragment: "",

			path: "/a.ts",

			query: "",

			scheme: "file",
		},
	});

	expect(DTOs[1].input).toEqual({ kind: 8 });

	expect(DTOs[2].input).toEqual({ kind: 0 });

	expect(DTOs[3].input).toEqual({
		kind: 1,

		uri: {
			authority: "",

			fragment: "",

			path: "/legacy.ts",

			query: "",

			scheme: "file",
		},
	});
};
