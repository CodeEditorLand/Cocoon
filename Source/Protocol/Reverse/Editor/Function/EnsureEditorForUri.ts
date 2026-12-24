/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EnsureEditorForUri.ts: EnsureEditorForUri.
 *
 * @module Protocol/Reverse/Editor/Function/EnsureEditorForUri
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import DocumentKeyOf from "../../Documents/Function/DocumentKeyOf.js";

import EditorDtoOf from "./EditorDtoOf.js";

import EditorMirrorOf from "./EditorMirrorOf.js";

/**
 * Returns the synthetic ext-host editor id for `Uri`, adding the editor when
 * the document is mirrored and no editor exists yet.
 */

export default (async (
	State: ReverseState,

	Uri: any,

	Position?: number,): Promise<string | undefined> => {
	const Key = DocumentKeyOf(Uri);

	if (!State.Documents.has(Key)) return undefined;

	const Mirror = EditorMirrorOf(State);

	let Id = Mirror.Editors.get(Key);

	if (Id !== undefined) return Id;

	Id = `land-editor-${Mirror.NextEditorId++}`;

	Mirror.Editors.set(Key, Id);

	Mirror.EditorUris.set(Id, Key);

	const DocumentsAndEditors = ProxyOf(State, "ExtHostDocumentsAndEditors");

	await DocumentsAndEditors.$acceptDocumentsAndEditorsDelta({
		addedEditors: [EditorDtoOf(Id, Uri, Position ?? 0)],
	});

	return Id;
});
