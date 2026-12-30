/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/ApplyDocumentsAndEditorsDelta.ts: ApplyDocumentsAndEditorsDelta.
 *
 * @module Protocol/EditorFlow/Editor/Function/ApplyDocumentsAndEditorsDelta
 */

import type ReverseState from "../../../Reverse/Contract/Interface/ReverseState.js";

import KeyOf from "../../../Reverse/Documents/Function/DocumentKeyOf.js";

import NormalizeRequiredURI from "../../../Reverse/Documents/Function/RequiredURIOf.js";

import { gRPCError, gRPCStatus } from "../../../Server.js";

import type EditorFlowEditor from "../../Contract/Interface/EditorFlowEditor.js";

import type EditorFlowState from "../../Contract/Interface/EditorFlowState.js";

import NormalizeAddedDocument from "../../Normalize/Document/Function/NormalizeAddedDocument.js";

import NormalizeAddedEditor from "../../Normalize/Document/Function/NormalizeAddedEditor.js";

import EditorDTOOf from "../../Normalize/Editor/Function/EditorDTOOf.js";

import EditorIDOf from "../../Normalize/Editor/Function/EditorIDOf.js";

import URILabelOf from "../../Normalize/Editor/Function/URILabelOf.js";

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

	Method: string,
): any | undefined => {

	const RemovedDocumentURIs: any[] = [];

	const RemovedDocumentKeys = new Set<string>();

	for (const Each of Array.isArray(Raw.removedDocuments)
		? Raw.removedDocuments
		: []) {
		const URI = NormalizeRequiredURI(
			Each &&
				typeof Each === "object" &&
				!Array.isArray(Each) &&
				(Each.uri !== undefined || Each.resource !== undefined)
				? (Each.uri ?? Each.resource)
				: Each,

			Method,
		);

		const Key = KeyOf(URI);

		if (RemovedDocumentKeys.has(Key)) continue;

		RemovedDocumentKeys.add(Key);

		RemovedDocumentURIs.push(URI);
	}

	const AddedDocuments: any[] = [];

	for (const Each of Array.isArray(Raw.addedDocuments)
		? Raw.addedDocuments
		: []) {
		AddedDocuments.push(NormalizeAddedDocument(Each, Method));
	}

	const RemovedEditorIDs: string[] = [];

	const RemovedEditorSet = new Set<string>();

	const QueueRemovedEditor = (Value: any): void => {
		const ID = EditorIDOf(Value, Method);

		if (RemovedEditorSet.has(ID)) return;

		RemovedEditorSet.add(ID);

		RemovedEditorIDs.push(ID);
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

	const RemoveEditor = (ID: string): void => {
		const Editor = NextEditors.get(ID);

		if (!Editor) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:UnknownEditor:${Method}:${ID}`,
			);
		}

		DetachedEditors.push(Editor);

		NextEditors.delete(ID);

		NextVisible.delete(ID);

		if (NextEditorByKey.get(Editor.Key) === ID) {
			NextEditorByKey.delete(Editor.Key);
		}

		if (NextActive === ID) {
			NextActive = null;

			ActiveTouched = true;
		}
	};

	// Invariant: removed documents remove their editors first.
	for (const Key of RemovedDocumentKeys) {
		const Owned: string[] = [];

		for (const [ID, Editor] of NextEditors) {
			if (Editor.Key === Key) Owned.push(ID);
		}

		for (const ID of Owned) {
			QueueRemovedEditor(ID);

			RemoveEditor(ID);
		}
	}

	for (const ID of RemovedEditorIDs) {
		// Vanilla `$acceptDocumentsAndEditorsDelta` ignores removedEditors ids
		// that are already gone; keep that idempotence for removal only.
		if (!NextEditors.has(ID)) continue;

		RemoveEditor(ID);
	}

	for (const Key of RemovedDocumentKeys) NextDocuments.delete(Key);

	for (const Document of AddedDocuments) {
		const Key = KeyOf(Document.uri);

		if (NextDocuments.has(Key)) {
			throw new gRPCError(
				gRPCStatus.InvalidArgument,

				`Cocoon:Reverse:DuplicateDocument:${Method}:${URILabelOf(Document.uri)}`,
			);
		}

		NextDocuments.set(Key, {
			IsDirty: Document.isDirty,

			IsReadonly: Document.isReadonly,

			Key,

			LanguageID: Document.languageId,

			Lines: [...Document.lines],

			Phase: "DocumentOpened",

			URI: Document.uri,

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

		NextEditors.set(Editor.ID, Editor);

		NextEditorByKey.set(Editor.Key, Editor.ID);

		NextVisible.add(Editor.ID);

		AddedEditors.push(Editor);
	}

	let NewActiveIncluded = false;

	if (Object.prototype.hasOwnProperty.call(Raw, "newActiveEditor")) {
		NewActiveIncluded = true;

		const RawActive = Raw.newActiveEditor;

		if (RawActive === null || RawActive === undefined) {
			NextActive = null;
		} else {
			const ActiveID = EditorIDOf(RawActive, Method);

			if (!NextEditors.has(ActiveID)) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:UnknownEditor:${Method}:${ActiveID}`,
				);
			}

			NextActive = ActiveID;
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

	if (RemovedDocumentURIs.length > 0) {
		Out.removedDocuments = RemovedDocumentURIs;
	}

	if (AddedDocuments.length > 0) Out.addedDocuments = AddedDocuments;

	if (RemovedEditorIDs.length > 0) Out.removedEditors = RemovedEditorIDs;

	if (AddedEditors.length > 0) {
		Out.addedEditors = AddedEditors.map(EditorDTOOf);
	}

	if (NewActiveIncluded || ActiveTouched) {
		Out.newActiveEditor = NextActive ?? null;
	}

	return Object.keys(Out).length > 0 ? Out : undefined;
};
