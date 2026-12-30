/**
 * # Cocoon/Source/Protocol/EditorFlow/Legacy/Function/AttachLegacyEditor.ts: AttachLegacyEditor.
 *
 * @module Protocol/EditorFlow/Legacy/Function/AttachLegacyEditor
 */

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import KeyOf from "../../../Reverse/Documents/Function/DocumentKeyOf.js";

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import AttachEditor from "../../Editor/Function/AttachEditor.js";

import SendDocumentsDelta from "../../Editor/Function/SendDocumentsDelta.js";

import EditorDTOOf from "../../Normalize/Editor/Function/EditorDTOOf.js";

/**
 * Attaches (if needed) the editor for a legacy URI-keyed event, sending
 * `addedEditors` before returning. Returns `undefined` when the document was
 * never announced.
 */

export default async (
	State: ReverseState,

	Flow: EditorFlowState,

	URI: any,

	Position: number,
): Promise<EditorFlowEditor | undefined> => {

	if (!Flow.Documents.has(KeyOf(URI))) return undefined;

	const { Added, Editor } = AttachEditor(Flow, URI, Position);

	if (Added) {
		await SendDocumentsDelta(State, {
			addedEditors: [EditorDTOOf(Editor)],
		});
	}

	return Editor;
};
