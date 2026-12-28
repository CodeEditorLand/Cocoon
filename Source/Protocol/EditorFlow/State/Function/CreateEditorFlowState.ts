/**
 * # Cocoon/Source/Protocol/EditorFlow/State/Function/CreateEditorFlowState.ts: CreateEditorFlowState.
 *
 * @module Protocol/EditorFlow/State/Function/CreateEditorFlowState
 */

import type EditorFlowDocument from "../../Contract/Interface/EditorFlowDocument.js";

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

/** Creates an empty editor-flow state. */

export default (): EditorFlowState => {

	return {
		ActiveEditor: null,

		Documents: new Map<string, EditorFlowDocument>(),

		EditorByKey: new Map<string, string>(),

		Editors: new Map<string, EditorFlowEditor>(),

		// Start high so a synthetic id cannot collide with ext-host editor ids
		// that survived a reconnect.
		NextEditorID: 1_000_000 + Math.floor(Math.random() * 1_000_000),

		TabGroups: [],

		Visible: new Set<string>(),
	};
};
