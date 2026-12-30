/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleActiveEditorChanged.ts: HandleActiveEditorChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleActiveEditorChanged
 */

import { NormalizeURI } from "../../../../InitData.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import KeyOf from "../../../../Reverse/Documents/Function/DocumentKeyOf.js";

import ActivateEditor from "../../../Editor/Function/ActivateEditor.js";

import AttachEditor from "../../../Editor/Function/AttachEditor.js";

import SendDocumentsDelta from "../../../Editor/Function/SendDocumentsDelta.js";

import ApplyLegacySelection from "../../../Legacy/Function/ApplyLegacySelection.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorDTOOf from "../../../Normalize/Editor/Function/EditorDTOOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `window.didChangeActiveTextEditor`. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> => {

	const Record = EditorEventRecordOf(Payload);

	const Flow = EditorFlowStateOf(State);

	const Normalized = NormalizeURI(
		Record?.uri ?? Record?.resource ?? Record?.uriComponents,
	);

	if (!(
		Normalized &&
		typeof Normalized === "object" &&
		typeof Normalized.scheme === "string" &&
		typeof Normalized.path === "string"
	)) {
		await SendDocumentsDelta(State, { newActiveEditor: null });

		ActivateEditor(Flow, null, Method);

		return;
	}

	if (!Flow.Documents.has(KeyOf(Normalized))) {
		if (Flow.ActiveEditor !== null) {
			await SendDocumentsDelta(State, { newActiveEditor: null });

			ActivateEditor(Flow, null, Method);
		}

		return;
	}

	const { Added, Editor } = AttachEditor(
		Flow,

		Normalized,

		LegacyViewColumnOf(Record) ?? 0,
	);

	if (Added) {
		await SendDocumentsDelta(State, {
			addedEditors: [EditorDTOOf(Editor)],

			newActiveEditor: Editor.ID,
		});
	} else if (Flow.ActiveEditor !== Editor.ID) {
		await SendDocumentsDelta(State, { newActiveEditor: Editor.ID });
	}

	if (Flow.ActiveEditor !== Editor.ID) {
		ActivateEditor(Flow, Editor.ID, Method);
	}

	if (Record?.selections !== undefined || Record?.selection !== undefined) {
		await ApplyLegacySelection(State, Flow, Editor, Record, Method);
	}

	const ViewColumn = LegacyViewColumnOf(Record);

	if (ViewColumn !== undefined && Editor.ViewColumn !== ViewColumn) {
		Editor.ViewColumn = ViewColumn;

		await ProxyOf(State, "ExtHostEditors").$acceptEditorPositionData({
			[Editor.ID]: ViewColumn,
		});
	}
};
