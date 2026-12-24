/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabGroup.ts: NormalizeTabGroup.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/NormalizeTabGroup
 */

import type EditorFlowState from "../../../Contract/Interface/EditorFlowState.js";

import type EditorFlowTabGroup from "../../../Contract/Interface/EditorFlowTabGroup.js";

import NormalizeTabDto from "./NormalizeTabDto.js";

/** Normalizes one tab group DTO (accepts Sky's `{ id, tabs }` and vanilla DTOs). */

export default (
	Group: any,

	Index: number,

	Flow: EditorFlowState,

	Method: string,

	ExistingGroup?: EditorFlowTabGroup,): EditorFlowTabGroup => {
	const Raw =
		Group && typeof Group === "object" && !Array.isArray(Group)
			? Group
			: {};

	const GroupId = String(
		Raw.groupId ?? Raw.id ?? ExistingGroup?.GroupId ?? Index,
	);

	const Vanilla =
		Raw.groupId !== undefined ||
		(Array.isArray(Raw.tabs) &&
			Raw.tabs.some(
				(Tab: any) =>
					Tab && typeof Tab === "object" && Tab.input !== undefined,
			));

	let ViewColumn = ExistingGroup?.ViewColumn ?? Index;

	if (typeof Raw.viewColumn === "number" && Number.isFinite(Raw.viewColumn)) {
		ViewColumn = Vanilla
			? Math.max(0, Math.floor(Raw.viewColumn))
			: Raw.viewColumn >= 1
				? Math.floor(Raw.viewColumn) - 1
				: Index;
	}

	const Shell: EditorFlowTabGroup = {
		GroupId,

		IsActive: Raw.isActive === true,

		Tabs: [],

		ViewColumn,
	};

	const UsedIds = new Set<string>();

	const RawTabs: any[] = Array.isArray(Raw.tabs)
		? Raw.tabs
		: ExistingGroup
			? ExistingGroup.Tabs
			: [];

	Shell.Tabs = RawTabs.map((Tab: any, TabIndex: number) =>
		NormalizeTabDto(Tab, Shell, TabIndex, Flow, Method, UsedIds),
	);

	return Shell;
};
