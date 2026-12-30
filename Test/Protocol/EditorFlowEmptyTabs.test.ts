/**
 * # Cocoon/Test/Protocol/EditorFlowEmptyTabs.test.ts: empty tab snapshots probe ext-host support.
 *
 * @module Test/Protocol/EditorFlowEmptyTabs
 *
 * ## Contract
 *
 * - An empty tab snapshot while no group is mirrored probes the ext host's
 *   `$acceptEditorTabModel([])`.
 * - When the ext host rejects an empty model (stock vanilla asserts an active
 *   group), the rejection is swallowed and later empty snapshots after groups
 *   existed are recorded in `Flow.TabGroups` but not forwarded.
 * - When the ext host accepts an empty model, later empty snapshots after
 *   groups existed are forwarded as `[]`.
 * - `MUST` fail on any violation; no silent skip.
 *
 * ## Limits
 *
 * - Uses a fake RPC proxy; no real ext host process is involved.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const Group = {

	groupId: "g1",

	isActive: true,

	tabs: [
		{
			id: "g1~a",

			input: { kind: 1, uri: "file:///a.ts" },

			isActive: true,

			isDirty: false,

			isPinned: false,

			isPreview: false,

			label: "a.ts",

			uri: "file:///a.ts",
		},
	],

	viewColumn: 0,
};

const MakeState = (
	Accept: (Groups: any[]) => Promise<void> | void,
): { Calls: any[][]; Flow: any; State: any } => {

	const Calls: any[][] = [];

	const State: any = {
		ExtHostContext: { ExtHostEditorTabs: "ExtHostEditorTabs" },

		RPC: {
			getProxy: () => ({
				$acceptEditorTabModel: async (Groups: any[]) => {
					Calls.push(Groups);

					await Accept(Groups);
				},
			}),
		},
	};

	return { Calls, Flow: undefined as any, State };
};

const Load = async () => {

	vi.resetModules();

	const [Handler, StateModule] = await Promise.all([
		import("../../Source/Protocol/EditorFlow/Handler/Tab/Function/HandleEditorTabModel.js"),

		import("../../Source/Protocol/EditorFlow/State/Function/CreateEditorFlowState.js"),
	]);

	return {
		CreateEditorFlowState: StateModule.default,

		HandleEditorTabModel: Handler.default,
	};
};

beforeEach(() => {
	vi.resetModules();
});

describe("Cocoon EditorFlow empty tab snapshots", () => {
	it("does not forward empty snapshots after groups when the ext host rejects them", async () => {
		const { CreateEditorFlowState, HandleEditorTabModel } = await Load();

		const { Calls, State } = MakeState((Groups) => {
			if (Groups.length === 0) {
				throw new Error("Argument is `undefined` or `null`.");
			}
		});

		State.EditorFlow = CreateEditorFlowState();

		// Probe while no group exists: rejection is remembered, not thrown.
		await HandleEditorTabModel(
			{ groups: [] },

			State,

			"$acceptTabsChanged",
		);

		expect(Calls).toHaveLength(1);

		expect(Calls[0]).toEqual([]);

		await HandleEditorTabModel(
			{ groups: [Group] },

			State,

			"$acceptTabsChanged",
		);

		expect(Calls).toHaveLength(2);

		await HandleEditorTabModel(
			{ groups: [] },

			State,

			"$acceptTabsChanged",
		);

		// Unsupported empty model is recorded but not forwarded.
		expect(Calls).toHaveLength(2);

		expect(State.EditorFlow.TabGroups).toEqual([]);
	});

	it("forwards empty snapshots after groups when the ext host accepts them", async () => {
		const { CreateEditorFlowState, HandleEditorTabModel } = await Load();

		const { Calls, State } = MakeState(() => {});

		State.EditorFlow = CreateEditorFlowState();

		await HandleEditorTabModel(
			{ groups: [] },

			State,

			"$acceptTabsChanged",
		);

		expect(Calls).toHaveLength(1);

		expect(Calls[0]).toEqual([]);

		await HandleEditorTabModel(
			{ groups: [Group] },

			State,

			"$acceptTabsChanged",
		);

		expect(Calls).toHaveLength(2);

		await HandleEditorTabModel(
			{ groups: [] },

			State,

			"$acceptTabsChanged",
		);

		expect(Calls).toHaveLength(3);

		expect(Calls[2]).toEqual([]);
	});
});
