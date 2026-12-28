/**
 * # Cocoon/Source/Protocol/EditorFlow/Editor/Function/ResolveEditorIDForURI.ts: ResolveEditorIDForURI.
 *
 * @module Protocol/EditorFlow/Editor/Function/ResolveEditorIDForURI
 */

import { NormalizeURI } from "../../../InitData.js";

import {
	Sleep,
	SystemClock,
	type Clock,
} from "@codeeditorland/common/Target/Function/Clock.js";

import { ResolveOperationClass } from "@codeeditorland/common/Generated/DecisionPolicy/DecisionPolicy.js";

import EditorDTOOf from "../../Normalize/Editor/Function/EditorDTOOf.js";

import KeyOf from "../../../Reverse/Documents/Function/DocumentKeyOf.js";

import LiveEditorFlows from "../../State/Value/LiveEditorFlows.js";

import AttachEditor from "./AttachEditor.js";

import SendDocumentsDelta from "./SendDocumentsDelta.js";

/**
 * Resolves the ext-host editor id for `RawURI` after Mountain opened the
 * document. Returns the id of an already-mirrored editor, or attaches one to a
 * live flow whose document is mirrored and announces it through
 * `$acceptDocumentsAndEditorsDelta` (`addedEditors`). Waits up to `TimeoutMs`
 * for the document mirror to appear (the ext host usually has it already
 * because `showTextDocument` receives an open `TextDocument`).
 *
 * State machine: `OpenRequested` -> `EditorShown` -> `EditorIDReturned`.
 */

export default async (
	RawURI: any,

	Position = 0,

	TimeoutMs = ResolveOperationClass(
		"Rpc.EditorFlow.ResolveEditorIDForURI",
	).TimeoutMilliseconds,

	Clock: Clock = SystemClock,
): Promise<string | undefined> => {
	const URI = NormalizeURI(RawURI);

	if (
		!URI ||
		typeof URI !== "object" ||
		typeof URI.scheme !== "string" ||
		typeof URI.path !== "string"
	) {
		return undefined;
	}

	const Key = KeyOf(URI);

	const Deadline = Clock.Uptime() + Math.max(0, TimeoutMs);

	for (;;) {
		const Entries = LiveEditorFlows.Entries().reverse();

		for (const [Flow] of Entries) {
			const ID = Flow.EditorByKey.get(Key);

			if (ID !== undefined && Flow.Editors.has(ID)) return ID;
		}

		for (const [Flow, State] of Entries) {
			if (!Flow.Documents.has(Key)) continue;

			const { Added, Editor } = AttachEditor(Flow, URI, Position);

			if (Added) {
				try {
					await SendDocumentsDelta(State, {
						addedEditors: [EditorDTOOf(Editor)],
					});
				} catch {
					/* ext host unavailable; the caller falls back */
				}
			}

			return Editor.ID;
		}

		if (Clock.Uptime() >= Deadline) return undefined;

		const Slept = await Sleep(Clock, 25);

		if (Slept !== "Elapsed") return undefined;
	}
};
