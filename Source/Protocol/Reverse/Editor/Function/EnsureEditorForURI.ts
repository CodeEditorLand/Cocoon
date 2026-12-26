/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EnsureEditorForURI.ts: EnsureEditorForURI.
 *
 * @module Protocol/Reverse/Editor/Function/EnsureEditorForURI
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import DocumentKeyOf from "../../Documents/Function/DocumentKeyOf.js";

import EditorDTOOf from "./EditorDTOOf.js";

import EditorMirrorOf from "./EditorMirrorOf.js";

/**
 * Returns the synthetic ext-host editor id for `Uri`, adding the editor when
 * the document is mirrored and no editor exists yet.
 */

export default async (
	State: ReverseState,

	Uri: any,

	Position?: number,
): Promise<string | undefined> => {

	const Key = DocumentKeyOf(Uri);

	if (!State.Documents.has(Key)) return undefined;

	const Mirror = EditorMirrorOf(State);

	let ID = Mirror.Editors.get(Key);

	if (ID !== undefined) return ID;

	ID = `land-editor-${Mirror.NextEditorID++}`;

	Mirror.Editors.set(Key, ID);

	Mirror.EditorUris.set(ID, Key);

	await ProxyOf(
		State,

		"ExtHostDocumentsAndEditors",
	).$acceptDocumentsAndEditorsDelta({
		addedEditors: [EditorDTOOf(ID, Uri, Position ?? 0)],
	});

	return ID;
};
