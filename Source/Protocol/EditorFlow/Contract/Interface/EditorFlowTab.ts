/**
 * # Cocoon/Source/Protocol/EditorFlow/Contract/Interface/EditorFlowTab.ts: EditorFlowTab.
 *
 * @module Protocol/EditorFlow/Contract/Interface/EditorFlowTab
 */

/** One mirrored tab. */

export default interface EditorFlowTab {

	ID: string;

	Label: string;

	Input: any;

	IsActive: boolean;

	IsDirty: boolean;

	IsPinned: boolean;

	IsPreview: boolean;
}
