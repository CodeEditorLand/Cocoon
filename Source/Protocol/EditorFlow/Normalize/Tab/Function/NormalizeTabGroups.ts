/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabGroups.ts: NormalizeTabGroups.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabGroups
 */

import type EditorFlowState from "../../../Contract/Interface/EditorFlowState.js";

import type EditorFlowTabGroup from "../../../Contract/Interface/EditorFlowTabGroup.js";

import NormalizeTabGroup from "./NormalizeTabGroup.js";

/** Normalizes a full tab-model snapshot. */

export default (
	Payload: any,

	Flow: EditorFlowState,

	Method: string,
): EditorFlowTabGroup[] => {

	let RawList: any[];

	if (Array.isArray(Payload)) {
		if (
			Payload.length === 1 &&
			Payload[0] &&
			typeof Payload[0] === "object" &&
			Array.isArray(Payload[0].groups)
		) {
			RawList = Payload[0].groups;
		} else {
			RawList = Payload;
		}
	} else if (
		Payload &&
		typeof Payload === "object" &&
		Array.isArray(Payload.groups)
	) {
		RawList = Payload.groups;
	} else if (
		Payload &&
		typeof Payload === "object" &&
		(Array.isArray(Payload.tabs) ||
			Payload.groupId !== undefined ||
			Payload.id !== undefined)
	) {
		RawList = [Payload];
	} else {
		RawList = [];
	}

	const Groups = RawList.map((Group: any, Index: number) =>
		NormalizeTabGroup(Group, Index, Flow, Method),
	);

	let ActiveSeen = false;

	for (const Group of Groups) {
		if (!Group.IsActive) continue;

		if (ActiveSeen) Group.IsActive = false;

		else ActiveSeen = true;
	}

	if (Groups.length > 0 && !ActiveSeen) {
		const First = Groups[0];

		if (First) First.IsActive = true;
	}

	for (const Group of Groups) {
		let TabActiveSeen = false;

		for (const Tab of Group.Tabs) {
			if (!Tab.IsActive) continue;

			if (TabActiveSeen) Tab.IsActive = false;

			else TabActiveSeen = true;
		}
	}

	return Groups;
};
