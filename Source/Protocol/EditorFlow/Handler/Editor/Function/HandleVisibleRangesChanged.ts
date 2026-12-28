/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleVisibleRangesChanged.ts: HandleVisibleRangesChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleVisibleRangesChanged
 */

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import RequireEditor from "../../../Editor/Function/RequireEditor.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import AttachLegacyEditor from "../../../Legacy/Function/AttachLegacyEditor.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyURIOf from "../../../Legacy/Function/LegacyURIOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorIDOf from "../../../Normalize/Editor/Function/EditorIDOf.js";

import RangeDTOsOf from "../../../Normalize/Selection/Function/RangeDTOsOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptVisibleRangesChanged` and the legacy visible-ranges alias. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> => {

	const Flow = EditorFlowStateOf(State);

	let Record: any;

	let ID: string | undefined;

	let RangesRaw: any;

	if (
		Array.isArray(Payload) &&
		Payload.length >= 2 &&
		(typeof Payload[0] === "string" || typeof Payload[0] === "number")
	) {
		ID = EditorIDOf(Payload[0], Method);

		RangesRaw = Payload[1];
	} else {
		Record = EditorEventRecordOf(Payload);

		const RawID = Record?.id ?? Record?.editorId;

		if (RawID !== undefined) {
			ID = EditorIDOf(RawID, Method);

			RangesRaw = Record?.visibleRanges ?? Record?.ranges;
		}
	}

	if (ID !== undefined) {
		const Editor = RequireEditor(Flow, ID, Method);

		const Ranges = RangeDTOsOf(RangesRaw);

		Editor.VisibleRanges = Ranges;

		TransitionEditor(Editor, "PropertiesChanged", Method);

		await ProxyOf(State, "ExtHostEditors").$acceptEditorPropertiesChanged(
			ID,

			{
				visibleRanges: Ranges,
			},
		);

		return;
	}

	const Editor = await AttachLegacyEditor(
		State,

		Flow,

		LegacyURIOf(Record, Method),

		LegacyViewColumnOf(Record) ?? 0,
	);

	if (!Editor) return;

	const Ranges = RangeDTOsOf(Record?.visibleRanges ?? Record?.ranges);

	Editor.VisibleRanges = Ranges;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	await ProxyOf(State, "ExtHostEditors").$acceptEditorPropertiesChanged(
		Editor.ID,

		{
			visibleRanges: Ranges,
		},
	);
};
