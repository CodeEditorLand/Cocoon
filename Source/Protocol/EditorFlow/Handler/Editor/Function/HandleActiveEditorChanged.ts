/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleActiveEditorChanged.ts: HandleActiveEditorChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleActiveEditorChanged
 */

import { NormalizeUri } from "../../../../InitData.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import ActivateEditor from "../../../Editor/Function/ActivateEditor.js";

import AttachEditor from "../../../Editor/Function/AttachEditor.js";

import SendDocumentsDelta from "../../../Editor/Function/SendDocumentsDelta.js";

import ApplyLegacySelection from "../../../Legacy/Function/ApplyLegacySelection.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorDtoOf from "../../../Normalize/Editor/Function/EditorDtoOf.js";

import KeyOf from "../../../Normalize/Editor/Function/KeyOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `window.didChangeActiveTextEditor`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Record = EditorEventRecordOf(Payload);

	const Flow = EditorFlowStateOf(State);

	const RawUri = Record?.uri ?? Record?.resource ?? Record?.uriComponents;

	const Normalized = NormalizeUri(RawUri);

	const HasUri =
		Normalized &&
		typeof Normalized === "object" &&
		typeof Normalized.scheme === "string" &&
		typeof Normalized.path === "string";

	if (!HasUri) {
		await SendDocumentsDelta(State, { newActiveEditor: null });

		ActivateEditor(Flow, null, Method);

		return;
	}

	const Key = KeyOf(Normalized);

	if (!Flow.Documents.has(Key)) {
		if (Flow.ActiveEditor !== null) {
			await SendDocumentsDelta(State, { newActiveEditor: null });

			ActivateEditor(Flow, null, Method);
		}

		return;
	}

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const { Added, Editor } = AttachEditor(Flow, Normalized, Position);

	if (Added) {
		await SendDocumentsDelta(State, {
			addedEditors: [EditorDtoOf(Editor)],

			newActiveEditor: Editor.Id,
		});
	} else if (Flow.ActiveEditor !== Editor.Id) {
		await SendDocumentsDelta(State, { newActiveEditor: Editor.Id });
	}

	if (Flow.ActiveEditor !== Editor.Id) {
		ActivateEditor(Flow, Editor.Id, Method);
	}

	if (Record?.selections !== undefined || Record?.selection !== undefined) {
		await ApplyLegacySelection(State, Flow, Editor, Record, Method);
	}

	const ViewColumn = LegacyViewColumnOf(Record);

	if (ViewColumn !== undefined && Editor.ViewColumn !== ViewColumn) {
		Editor.ViewColumn = ViewColumn;

		const Editors = ProxyOf(State, "ExtHostEditors");

		await Editors.$acceptEditorPositionData({
			[Editor.Id]: ViewColumn,
		});
	}
});
