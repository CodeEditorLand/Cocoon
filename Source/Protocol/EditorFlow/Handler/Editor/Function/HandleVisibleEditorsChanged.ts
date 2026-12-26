/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleVisibleEditorsChanged.ts: HandleVisibleEditorsChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleVisibleEditorsChanged
 */

import { NormalizeURI } from "../../../../InitData.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import AttachEditor from "../../../Editor/Function/AttachEditor.js";

import DetachEditor from "../../../Editor/Function/DetachEditor.js";

import SendDocumentsDelta from "../../../Editor/Function/SendDocumentsDelta.js";

import VisibleURIsOf from "../../../Legacy/Function/VisibleURIsOf.js";

import EditorDTOOf from "../../../Normalize/Editor/Function/EditorDTOOf.js";

import KeyOf from "../../../Normalize/Editor/Function/KeyOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

/** Handles `$acceptVisibleEditorsChanged` / visible-editor reconciliation. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> => {

	const Flow = EditorFlowStateOf(State);

	const NextIDs = new Set<string>();

	const AddedEditors: any[] = [];

	for (const Raw of VisibleURIsOf(Payload)) {
		const Uri = NormalizeURI(Raw);

		if (
			!Uri ||
			typeof Uri !== "object" ||
			typeof Uri.scheme !== "string" ||
			typeof Uri.path !== "string"
		) {
			continue;
		}

		// Non-text editors (webviews, terminals) have no mirrored document and
		// therefore no ext-host text editor.
		if (!Flow.Documents.has(KeyOf(Uri))) continue;

		const { Added, Editor } = AttachEditor(Flow, Uri, 0);

		if (Added) AddedEditors.push(EditorDTOOf(Editor));

		NextIDs.add(Editor.ID);
	}

	const RemovedEditors: string[] = [];

	let ClearedActive = false;

	for (const ID of [...Flow.Visible]) {
		if (NextIDs.has(ID)) continue;

		const Result = DetachEditor(Flow, ID, Method);

		if (Result.Detached) RemovedEditors.push(ID);

		if (Result.ClearedActive) ClearedActive = true;
	}

	Flow.Visible = NextIDs;

	if (
		AddedEditors.length === 0 &&
		RemovedEditors.length === 0 &&
		!ClearedActive
	) {
		return;
	}

	const Delta: any = {};

	if (AddedEditors.length > 0) Delta.addedEditors = AddedEditors;

	if (RemovedEditors.length > 0) Delta.removedEditors = RemovedEditors;

	if (ClearedActive) Delta.newActiveEditor = null;

	await SendDocumentsDelta(State, Delta);
};
