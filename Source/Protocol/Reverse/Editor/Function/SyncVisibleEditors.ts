/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/SyncVisibleEditors.ts: SyncVisibleEditors.
 *
 * @module Protocol/Reverse/Editor/Function/SyncVisibleEditors
 */

import { NormalizeURI } from "../../../InitData.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import DocumentKeyOf from "../../Documents/Function/DocumentKeyOf.js";

import EditorDTOOf from "./EditorDTOOf.js";

import EditorMirrorOf from "./EditorMirrorOf.js";

/** Reconciles the ext-host visible-editor set with Mountain's URI snapshot. */

export default async (
	State: ReverseState,

	URIs: any[],
): Promise<void> => {

	const Mirror = EditorMirrorOf(State);

	const NextIDs = new Set<string>();

	const AddedEditors: any[] = [];

	for (const Raw of URIs) {
		const URI = NormalizeURI(Raw);

		if (!URI || typeof URI.scheme !== "string") continue;

		const Key = DocumentKeyOf(URI);

		if (!State.Documents.has(Key)) continue;

		let ID = Mirror.Editors.get(Key);

		if (ID === undefined) {
			ID = `land-editor-${Mirror.NextEditorID++}`;

			Mirror.Editors.set(Key, ID);

			Mirror.EditorURIs.set(ID, Key);

			AddedEditors.push(EditorDTOOf(ID, URI, 0));
		}

		NextIDs.add(ID);
	}

	const RemovedEditors: string[] = [];

	for (const ID of [...Mirror.Visible]) {
		if (NextIDs.has(ID)) continue;

		RemovedEditors.push(ID);

		const Key = Mirror.EditorURIs.get(ID);

		if (Key !== undefined) {
			Mirror.Editors.delete(Key);

			Mirror.EditorURIs.delete(ID);
		}
	}

	Mirror.Visible.clear();

	for (const ID of NextIDs) Mirror.Visible.add(ID);

	if (AddedEditors.length === 0 && RemovedEditors.length === 0) return;

	const Delta: any = {};

	if (AddedEditors.length > 0) Delta.addedEditors = AddedEditors;

	if (RemovedEditors.length > 0) Delta.removedEditors = RemovedEditors;

	await ProxyOf(
		State,

		"ExtHostDocumentsAndEditors",
	).$acceptDocumentsAndEditorsDelta(Delta);
};
