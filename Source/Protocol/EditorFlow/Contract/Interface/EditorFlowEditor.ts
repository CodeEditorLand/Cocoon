/**
 * # Cocoon/Source/Protocol/EditorFlow/Contract/Interface/EditorFlowEditor.ts: EditorFlowEditor.
 *
 * @module Protocol/EditorFlow/Contract/Interface/EditorFlowEditor
 */

import type EditorLifecyclePhase from "../Type/EditorLifecyclePhase.js";

/** One mirrored text editor (`id -> {uri, viewColumn, selections, options, visibleRanges, diffInfo}`). */

export default interface EditorFlowEditor {

	ID: string;

	Uri: any;

	Key: string;

	/** 0-based `EditorGroupColumn`. */
	ViewColumn: number;

	/** Vanilla 1-based `Selection` DTOs. */
	Selections: any[];

	/** Complete vanilla `TextEditorOptions` DTO. */
	Options: any;

	/** Vanilla 1-based `Range` DTOs. */
	VisibleRanges: any[];

	/** Vanilla `ITextEditorDiffInformation[]` or `undefined`. */
	DiffInfo: any;

	Phase: EditorLifecyclePhase;

	History: string[];
}
