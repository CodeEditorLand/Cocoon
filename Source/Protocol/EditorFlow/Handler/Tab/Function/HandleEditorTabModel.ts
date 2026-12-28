/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Tab/Function/HandleEditorTabModel.ts: HandleEditorTabModel.
 *
 * @module Protocol/EditorFlow/Handler/Tab/Function/HandleEditorTabModel
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import NormalizeTabGroups from "../../../Normalize/Tab/Function/NormalizeTabGroups.js";

import TabGroupDTOOf from "../../../Normalize/Tab/Function/TabGroupDTOOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/**
 * Whether the ext host's `$acceptEditorTabModel` tolerates an empty snapshot.
 * Vanilla asserts a defined active group and throws after clearing its group
 * array without firing `onDidChangeTabGroups`, so an empty model is only
 * forwarded once a probe (an empty snapshot while no group was mirrored yet)
 * has succeeded. `undefined` means not probed yet.
 */
let EmptyTabModelSupported: boolean | undefined;

/** Handles `$acceptTabsChanged` / `$acceptEditorTabModel`. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> => {

	const Flow = EditorFlowStateOf(State);

	const HadGroups = Flow.TabGroups.length > 0;

	const Groups = NormalizeTabGroups(Payload, Flow, Method);

	Flow.TabGroups = Groups;

	if (Groups.length === 0) {
		// The ext-host tab model cannot represent "no groups" on the stock
		// implementation (it asserts an active group). Probe only when the
		// ext host holds no groups yet, so a rejection cannot wipe live state;
		// a successful probe marks empty snapshots as safe to forward.
		if (EmptyTabModelSupported === false) return;

		if (HadGroups && EmptyTabModelSupported !== true) return;

		try {
			await ProxyOf(State, "ExtHostEditorTabs").$acceptEditorTabModel([]);

			EmptyTabModelSupported = true;
		} catch {
			EmptyTabModelSupported = false;
		}

		return;
	}

	await ProxyOf(State, "ExtHostEditorTabs").$acceptEditorTabModel(
		Groups.map(TabGroupDTOOf),
	);
};
