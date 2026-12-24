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

import LegacyUriOf from "../../../Legacy/Function/LegacyUriOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import EditorIdOf from "../../../Normalize/Editor/Function/EditorIdOf.js";

import RangeDtosOf from "../../../Normalize/Selection/Function/RangeDtosOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptVisibleRangesChanged` and the legacy visible-ranges alias. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Flow = EditorFlowStateOf(State);

	let Record: any;

	let Id: string | undefined;

	let RangesRaw: any;

	if (
		Array.isArray(Payload) &&
		Payload.length >= 2 &&
		(typeof Payload[0] === "string" || typeof Payload[0] === "number")
	) {
		Id = EditorIdOf(Payload[0], Method);

		RangesRaw = Payload[1];
	} else {
		Record = EditorEventRecordOf(Payload);

		const RawId = Record?.id ?? Record?.editorId;

		if (RawId !== undefined) {
			Id = EditorIdOf(RawId, Method);

			RangesRaw = Record?.visibleRanges ?? Record?.ranges;
		}
	}

	if (Id !== undefined) {
		const Editor = RequireEditor(Flow, Id, Method);

		const Ranges = RangeDtosOf(RangesRaw);

		Editor.VisibleRanges = Ranges;

		TransitionEditor(Editor, "PropertiesChanged", Method);

		const Editors = ProxyOf(State, "ExtHostEditors");

		await Editors.$acceptEditorPropertiesChanged(Id, {
			visibleRanges: Ranges,
		});

		return;
	}

	const Uri = LegacyUriOf(Record, Method);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Editor = await AttachLegacyEditor(State, Flow, Uri, Position);

	if (!Editor) return;

	const Ranges = RangeDtosOf(Record?.visibleRanges ?? Record?.ranges);

	Editor.VisibleRanges = Ranges;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPropertiesChanged(Editor.Id, {
		visibleRanges: Ranges,
	});
});
