/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/SyncVisibleEditors.ts: SyncVisibleEditors.
 *
 * @module Protocol/Reverse/Editor/Function/SyncVisibleEditors
 */

import { NormalizeUri } from "../../../InitData.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import DocumentKeyOf from "../../Documents/Function/DocumentKeyOf.js";

import EditorDtoOf from "./EditorDtoOf.js";

import EditorMirrorOf from "./EditorMirrorOf.js";

/** Reconciles the ext-host visible-editor set with Mountain's URI snapshot. */

export default (async (
	State: ReverseState,

	Uris: any[],): Promise<void> => {
	const Mirror = EditorMirrorOf(State);

	const NextIds = new Set<string>();

	const AddedEditors: any[] = [];

	for (const Raw of Uris) {
		const Uri = NormalizeUri(Raw);

		if (!Uri || typeof Uri.scheme !== "string") continue;

		const Key = DocumentKeyOf(Uri);

		if (!State.Documents.has(Key)) continue;

		let Id = Mirror.Editors.get(Key);

		if (Id === undefined) {
			Id = `land-editor-${Mirror.NextEditorId++}`;

			Mirror.Editors.set(Key, Id);

			Mirror.EditorUris.set(Id, Key);

			AddedEditors.push(EditorDtoOf(Id, Uri, 0));
		}

		NextIds.add(Id);
	}

	const RemovedEditors: string[] = [];

	for (const Id of [...Mirror.Visible]) {
		if (NextIds.has(Id)) continue;

		RemovedEditors.push(Id);

		const Key = Mirror.EditorUris.get(Id);

		if (Key !== undefined) {
			Mirror.Editors.delete(Key);

			Mirror.EditorUris.delete(Id);
		}
	}

	Mirror.Visible.clear();

	for (const Id of NextIds) Mirror.Visible.add(Id);

	if (AddedEditors.length === 0 && RemovedEditors.length === 0) return;

	const Delta: any = {};

	if (AddedEditors.length > 0) Delta.addedEditors = AddedEditors;

	if (RemovedEditors.length > 0) Delta.removedEditors = RemovedEditors;

	const DocumentsAndEditors = ProxyOf(State, "ExtHostDocumentsAndEditors");

	await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta(Delta);
});
