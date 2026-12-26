/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Tab/Function/MergeTabRaw.ts: MergeTabRaw.
 *
 * @module Protocol/EditorFlow/Normalize/Tab/Function/MergeTabRaw
 */

import type EditorFlowTab from "../../../Contract/Interface/EditorFlowTab.js";

/** Merges a partial tab DTO with the existing mirrored tab. */

export default (TabRaw: any, Base: EditorFlowTab): any => {

	const Raw =
		TabRaw && typeof TabRaw === "object" && !Array.isArray(TabRaw)

			? TabRaw
			: {};

	return {
		...Raw,

		id: Raw.id ?? Base.ID,

		input: Raw.input ?? Base.Input,

		isActive:
			typeof Raw.isActive === "boolean" ? Raw.isActive : Base.IsActive,

		isDirty: typeof Raw.isDirty === "boolean" ? Raw.isDirty : Base.IsDirty,

		isPinned:
			typeof Raw.isPinned === "boolean" ? Raw.isPinned : Base.IsPinned,

		isPreview:
			typeof Raw.isPreview === "boolean" ? Raw.isPreview : Base.IsPreview,

		label: Raw.label ?? Base.Label,
	};
};
