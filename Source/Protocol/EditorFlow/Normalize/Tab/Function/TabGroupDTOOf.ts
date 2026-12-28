/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/TabGroupDTOOf.ts: TabGroupDTOOf.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/TabGroupDTOOf
 */

import type EditorFlowTabGroup from "../../../Contract/Interface/EditorFlowTabGroup.js";

import TabDTOOf from "./TabDTOOf.js";

/** Converts one internal tab group to the vanilla `IEditorTabGroupDto` wire shape. */

export default (Group: EditorFlowTabGroup): any => {

	return {
		groupId: Group.GroupID,

		isActive: Group.IsActive,

		tabs: Group.Tabs.map(TabDTOOf),

		viewColumn: Group.ViewColumn,
	};
};
