/**
 * # Cocoon/Source/Protocol/EditorFlow/Contract/Interface/EditorFlowTabGroup.ts: EditorFlowTabGroup.
 *
 * @module Protocol/EditorFlow/Contract/Interface/EditorFlowTabGroup
 */

import type EditorFlowTab from "./EditorFlowTab.js";

/** One mirrored tab group. */

export default interface EditorFlowTabGroup {

	GroupID: string;

	IsActive: boolean;

	/** 0-based `EditorGroupColumn`. */
	ViewColumn: number;

	Tabs: EditorFlowTab[];
}
