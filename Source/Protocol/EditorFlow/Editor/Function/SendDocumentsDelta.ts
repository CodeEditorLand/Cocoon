/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/SendDocumentsDelta.ts: SendDocumentsDelta.
 *
 * @module Protocol/EditorFlow/Editor/Function/SendDocumentsDelta
 */

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import ProxyOf from "../../State/Function/ProxyOf.js";

/** Sends one normalized `$acceptDocumentsAndEditorsDelta`. */

export default (async (
	State: ReverseState,

	Delta: any,): Promise<void> => {
	const DocumentsAndEditors = ProxyOf(State, "ExtHostDocumentsAndEditors");

	await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta(Delta);
});
