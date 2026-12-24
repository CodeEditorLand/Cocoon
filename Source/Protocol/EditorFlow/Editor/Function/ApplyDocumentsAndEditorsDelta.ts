/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/ApplyDocumentsAndEditorsDelta.ts: ApplyDocumentsAndEditorsDelta.
 *
 * @module Protocol/EditorFlow/Editor/Function/ApplyDocumentsAndEditorsDelta
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import NormalizeAddedDocument from "../../Normalize/Document/Function/NormalizeAddedDocument.js";

import NormalizeAddedEditor from "../../Normalize/Document/Function/NormalizeAddedEditor.js";

import EditorDtoOf from "../../Normalize/Editor/Function/EditorDtoOf.js";

import EditorIdOf from "../../Normalize/Editor/Function/EditorIdOf.js";

import KeyOf from "../../Normalize/Editor/Function/KeyOf.js";

import NormalizeRequiredUri from "../../Normalize/Editor/Function/NormalizeRequiredUri.js";

import UriLabelOf from "../../Normalize/Editor/Function/UriLabelOf.js";

import ActivateEditor from "./ActivateEditor.js";

import TransitionEditor from "./TransitionEditor.js";

/**
 * Applies a full `$acceptDocumentsAndEditorsDelta` to the state and returns
 * the normalized delta to forward (or `undefined` when nothing changed).
 */

export default (
	State: ReverseState,

	Flow: EditorFlowState,

	Raw: any,

	Method: string,): any | undefined => {
	const RemovedDocumentUris: any[] = [];

	const RemovedDocumentKeys = new Set<string>();

	for (const Each of Array.isArray(Raw.removedDocuments)
		? Raw.removedDocuments
		: []) {
		const Candidate =
			Each &&
			typeof Each === "object" &&
			!Array.isArray(Each) &&
			(Each.uri !== undefined || Each.resource !== undefined)
				? (Each.uri ?? Each.resource)
				: Each;

		const Uri = NormalizeRequiredUri(Candidate, Method);

		const Key = KeyOf(Uri);

		if (RemovedDocumentKeys.has(Key)) continue;

		RemovedDocumentKeys.add(Key);

		RemovedDocumentUris.push(Uri);
	}

	const AddedDocuments: any[] = [];

	for (const Each of Array.isArray(Raw.addedDocuments)
		? Raw.addedDocuments
		: []) {
		AddedDocuments.push(NormalizeAddedDocument(Each, Method));
	}

	const RemovedEditorIds: string[] = [];

	const RemovedEditorSet = new Set<string>();

	const QueueRemovedEditor = (Value: any): void => {
		const Id = EditorIdOf(Value, Method);

		if (RemovedEditorSet.has(Id)) return;

		RemovedEditorSet.add(Id);

		RemovedEditorIds.push(Id);
	};

	for (const Each of Array.isArray(Raw.removedEditors)
		? Raw.removedEditors
		: []) {
		QueueRemovedEditor(Each);
	}

	const NextDocuments = new Map(Flow.Documents);

	const NextEditors = new Map(Flow.Editors);

	const NextEditorByKey = new Map(Flow.EditorByKey);

	const NextVisible = new Set(Flow.Visible);

	let NextActive: string | null = Flow.ActiveEditor;

	let ActiveTouched = false;

	const DetachedEditors: EditorFlowEditor[] = [];

	const RemoveEditor = (Id: string): void => {
		const Editor = NextEditors.get(Id);

		if (!Editor) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:UnknownEditor:${Method}:${Id}`,
			);
		}

		DetachedEditors.push(Editor);

		NextEditors.delete(Id);

		NextVisible.delete(Id);

		if (NextEditorByKey.get(Editor.Key) === Id) {
			NextEditorByKey.delete(Editor.Key);
		}

		if (NextActive === Id) {
			NextActive = null;

			ActiveTouched = true;
		}
	};

	// Invariant: removed documents remove their editors first.
	for (const Key of RemovedDocumentKeys) {
		const Owned: string[] = [];

		for (const [Id, Editor] of NextEditors) {
			if (Editor.Key === Key) Owned.push(Id);
		}

		for (const Id of Owned) {
			QueueRemovedEditor(Id);

			RemoveEditor(Id);
		}
	}

	for (const Id of RemovedEditorIds) {
		// Vanilla `$acceptDocumentsAndEditorsDelta` ignores removedEditors ids
		// that are already gone; keep that idempotence for removal only.
		if (!NextEditors.has(Id)) continue;

		RemoveEditor(Id);
	}

	for (const Key of RemovedDocumentKeys) NextDocuments.delete(Key);

	for (const Document of AddedDocuments) {
		const Key = KeyOf(Document.uri);

		if (NextDocuments.has(Key)) {
			throw new GrpcError(
				GrpcStatus.InvalidArgument,

				`Cocoon:Reverse:DuplicateDocument:${Method}:${UriLabelOf(Document.uri)}`,
			);
		}

		NextDocuments.set(Key, {
			IsDirty: Document.isDirty,

			IsReadonly: Document.isReadonly,

			Key,

			LanguageId: Document.languageId,

			Lines: [...Document.lines],

			Phase: "DocumentOpened",

			Uri: Document.uri,

			Version: Document.versionId,
		});
	}

	const AddedEditors: EditorFlowEditor[] = [];

	for (const Each of Array.isArray(Raw.addedEditors)
		? Raw.addedEditors
		: []) {
		const Editor = NormalizeAddedEditor(
			Each,

			Method,

			NextEditors,

			NextDocuments,
		);

		NextEditors.set(Editor.Id, Editor);

		NextEditorByKey.set(Editor.Key, Editor.Id);

		NextVisible.add(Editor.Id);

		AddedEditors.push(Editor);
	}

	let NewActiveIncluded = false;

	if (Object.prototype.hasOwnProperty.call(Raw, "newActiveEditor")) {
		NewActiveIncluded = true;

		const RawActive = Raw.newActiveEditor;

		if (RawActive === null || RawActive === undefined) {
			NextActive = null;
		} else {
			const ActiveId = EditorIdOf(RawActive, Method);

			if (!NextEditors.has(ActiveId)) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:UnknownEditor:${Method}:${ActiveId}`,
				);
			}

			NextActive = ActiveId;
		}
	}

	if (NextActive !== null && !NextEditors.has(NextActive)) {
		NextActive = null;

		ActiveTouched = true;
	}

	for (const Editor of DetachedEditors) {
		TransitionEditor(Editor, "EditorDetached", Method);
	}

	Flow.Documents = NextDocuments;

	Flow.Editors = NextEditors;

	Flow.EditorByKey = NextEditorByKey;

	Flow.Visible = NextVisible;

	if (NextActive !== Flow.ActiveEditor) {
		ActivateEditor(Flow, NextActive, Method);
	} else {
		Flow.ActiveEditor = NextActive;
	}

	for (const Document of AddedDocuments) {
		State.Documents.set(KeyOf(Document.uri), [...Document.lines]);
	}

	for (const Key of RemovedDocumentKeys) State.Documents.delete(Key);

	const Out: any = {};

	if (RemovedDocumentUris.length > 0) {
		Out.removedDocuments = RemovedDocumentUris;
	}

	if (AddedDocuments.length > 0) Out.addedDocuments = AddedDocuments;

	if (RemovedEditorIds.length > 0) Out.removedEditors = RemovedEditorIds;

	if (AddedEditors.length > 0) {
		Out.addedEditors = AddedEditors.map(EditorDtoOf);
	}

	if (NewActiveIncluded || ActiveTouched) {
		Out.newActiveEditor = NextActive ?? null;
	}

	return Object.keys(Out).length > 0 ? Out : undefined;
};
