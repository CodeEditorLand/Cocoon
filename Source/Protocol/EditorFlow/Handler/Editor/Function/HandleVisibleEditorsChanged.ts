/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleVisibleEditorsChanged.ts: HandleVisibleEditorsChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleVisibleEditorsChanged
 */

import { NormalizeUri } from "../../../../InitData.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import AttachEditor from "../../../Editor/Function/AttachEditor.js";

import DetachEditor from "../../../Editor/Function/DetachEditor.js";

import SendDocumentsDelta from "../../../Editor/Function/SendDocumentsDelta.js";

import VisibleUrisOf from "../../../Legacy/Function/VisibleUrisOf.js";

import EditorDtoOf from "../../../Normalize/Editor/Function/EditorDtoOf.js";

import KeyOf from "../../../Normalize/Editor/Function/KeyOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

/** Handles `$acceptVisibleEditorsChanged` / visible-editor reconciliation. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Flow = EditorFlowStateOf(State);

	const NextIds = new Set<string>();

	const AddedEditors: any[] = [];

	for (const Raw of VisibleUrisOf(Payload)) {
		const Uri = NormalizeUri(Raw);

		if (
			!Uri ||
			typeof Uri !== "object" ||
			typeof Uri.scheme !== "string" ||
			typeof Uri.path !== "string"
		) {
			continue;
		}

		const Key = KeyOf(Uri);

		// Non-text editors (webviews, terminals) have no mirrored document and
		// therefore no ext-host text editor.
		if (!Flow.Documents.has(Key)) continue;

		const { Added, Editor } = AttachEditor(Flow, Uri, 0);

		if (Added) AddedEditors.push(EditorDtoOf(Editor));

		NextIds.add(Editor.Id);
	}

	const RemovedEditors: string[] = [];

	let ClearedActive = false;

	for (const Id of [...Flow.Visible]) {
		if (NextIds.has(Id)) continue;

		const Result = DetachEditor(Flow, Id, Method);

		if (Result.Detached) RemovedEditors.push(Id);

		if (Result.ClearedActive) ClearedActive = true;
	}

	Flow.Visible = NextIds;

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
});
