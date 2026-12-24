/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Tab/Function/HandleEditorTabModel.ts: HandleEditorTabModel.
 *
 * @module Protocol/EditorFlow/Handler/Tab/Function/HandleEditorTabModel
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import NormalizeTabGroups from "../../../Normalize/Tab/Function/NormalizeTabGroups.js";

import TabGroupDtoOf from "../../../Normalize/Tab/Function/TabGroupDtoOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptTabsChanged` / `$acceptEditorTabModel`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Flow = EditorFlowStateOf(State);

	const Groups = NormalizeTabGroups(Payload, Flow, Method);

	Flow.TabGroups = Groups;

	if (Groups.length === 0) return;

	const EditorTabs = ProxyOf(State, "ExtHostEditorTabs");

	await EditorTabs.$acceptEditorTabModel(Groups.map(TabGroupDtoOf));
});
