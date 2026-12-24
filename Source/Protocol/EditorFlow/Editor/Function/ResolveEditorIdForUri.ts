/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/ResolveEditorIdForUri.ts: ResolveEditorIdForUri.
 *
 * @module Protocol/EditorFlow/Editor/Function/ResolveEditorIdForUri
 */

import { NormalizeUri } from "../../../InitData.js";

import EditorDtoOf from "../../Normalize/Editor/Function/EditorDtoOf.js";

import KeyOf from "../../Normalize/Editor/Function/KeyOf.js";

import LiveEditorFlows from "../../State/Value/LiveEditorFlows.js";

import AttachEditor from "./AttachEditor.js";

import SendDocumentsDelta from "./SendDocumentsDelta.js";

/**
 * Resolves the ext-host editor id for `RawUri` after Mountain opened the
 * document. Returns the id of an already-mirrored editor, or attaches one to a
 * live flow whose document is mirrored and announces it through
 * `$acceptDocumentsAndEditorsDelta` (`addedEditors`). Waits up to `TimeoutMs`
 * for the document mirror to appear (the ext host usually has it already
 * because `showTextDocument` receives an open `TextDocument`).
 *
 * State machine: `OpenRequested` -> `EditorShown` -> `EditorIdReturned`.
 */

export default (async (
	RawUri: any,

	Position = 0,

	TimeoutMs = 4000,): Promise<string | undefined> => {
	const Uri = NormalizeUri(RawUri);

	if (
		!Uri ||
		typeof Uri !== "object" ||
		typeof Uri.scheme !== "string" ||
		typeof Uri.path !== "string"
	) {
		return undefined;
	}

	const Key = KeyOf(Uri);

	const Deadline = Date.now() + Math.max(0, TimeoutMs);

	for (;;) {
		const Entries = [...LiveEditorFlows.entries()].reverse();

		for (const [Flow] of Entries) {
			const Id = Flow.EditorByKey.get(Key);

			if (Id !== undefined && Flow.Editors.has(Id)) return Id;
		}

		for (const [Flow, State] of Entries) {
			if (!Flow.Documents.has(Key)) continue;

			const { Added, Editor } = AttachEditor(Flow, Uri, Position);

			if (Added) {
				try {
					await SendDocumentsDelta(State, {
						addedEditors: [EditorDtoOf(Editor)],
					});
				} catch {
					/* ext host unavailable; the caller falls back */
				}
			}

			return Editor.Id;
		}

		if (Date.now() >= Deadline) return undefined;

		await new Promise<void>((Resolve) => {
			setTimeout(() => Resolve(), 25);
		});
	}
});
