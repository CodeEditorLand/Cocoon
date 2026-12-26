/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/TabDTOOf.ts: TabDTOOf.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/TabDTOOf
 */

import type EditorFlowTab from "../../../Contract/Interface/EditorFlowTab.js";

/** Converts one internal tab to the vanilla `ITabDto` wire shape. */

export default (Tab: EditorFlowTab): any => {

	return {
		id: Tab.ID,

		input: Tab.Input,

		isActive: Tab.IsActive,

		isDirty: Tab.IsDirty,

		isPinned: Tab.IsPinned,

		isPreview: Tab.IsPreview,

		label: Tab.Label,
	};
};
