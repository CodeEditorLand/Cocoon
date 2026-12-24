/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/TabGroupDtoOf.ts: TabGroupDtoOf.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/TabGroupDtoOf
 */

import type EditorFlowTabGroup from "../../../Contract/Interface/EditorFlowTabGroup.js";

import TabDtoOf from "./TabDtoOf.js";

/** Converts one internal tab group to the vanilla `IEditorTabGroupDto` wire shape. */

export default (Group: EditorFlowTabGroup): any => {
	return {
		groupId: Group.GroupId,

		isActive: Group.IsActive,

		tabs: Group.Tabs.map(TabDtoOf),

		viewColumn: Group.ViewColumn,
	};
};
