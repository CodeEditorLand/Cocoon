/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleModelRemoved.ts: HandleModelRemoved.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleModelRemoved
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import ApplyDocumentsAndEditorsDelta from "../../../Editor/Function/ApplyDocumentsAndEditorsDelta.js";

import SendDocumentsDelta from "../../../Editor/Function/SendDocumentsDelta.js";

import DocumentUriFromPayload from "../../../Legacy/Function/DocumentUriFromPayload.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

/** Handles `$acceptModelRemoved` (removes editors before the document). */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Uri = DocumentUriFromPayload(Payload, Method);

	const Flow = EditorFlowStateOf(State);

	const Delta = ApplyDocumentsAndEditorsDelta(
		State,

		Flow,

		{ removedDocuments: [Uri] },

		Method,
	);

	if (Delta) await SendDocumentsDelta(State, Delta);
});
