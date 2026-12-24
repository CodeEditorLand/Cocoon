/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/TabDtoOf.ts: TabDtoOf.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/TabDtoOf
 */

import type EditorFlowTab from "../../../Contract/Interface/EditorFlowTab.js";

/** Converts one internal tab to the vanilla `ITabDto` wire shape. */

export default (Tab: EditorFlowTab): any => {
	return {
		id: Tab.Id,

		input: Tab.Input,

		isActive: Tab.IsActive,

		isDirty: Tab.IsDirty,

		isPinned: Tab.IsPinned,

		isPreview: Tab.IsPreview,

		label: Tab.Label,
	};
};
