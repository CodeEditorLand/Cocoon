/**
 * # Cocoon/Source/Protocol/EditorFlow/Contract/Interface/EditorFlowState.ts: EditorFlowState.
 *
 * @module Protocol/EditorFlow/Contract/Interface/EditorFlowState
 */

import type EditorFlowDocument from "./EditorFlowDocument.js";

import type EditorFlowEditor from "./EditorFlowEditor.js";

import type EditorFlowTabGroup from "./EditorFlowTabGroup.js";

/** Complete editor/tab state for one reverse dispatcher. */

export default interface EditorFlowState {

	Documents: Map<string, EditorFlowDocument>;

	Editors: Map<string, EditorFlowEditor>;

	EditorByKey: Map<string, string>;

	Visible: Set<string>;

	TabGroups: EditorFlowTabGroup[];

	ActiveEditor: string | null;

	NextEditorID: number;
}
