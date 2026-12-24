/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleDiffInformationChanged.ts: HandleDiffInformationChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleDiffInformationChanged
 */

import { NormalizeUri } from "../../../../InitData.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import AttachLegacyEditor from "../../../Legacy/Function/AttachLegacyEditor.js";

import EditorEventRecordOf from "../../../Legacy/Function/EditorEventRecordOf.js";

import LegacyViewColumnOf from "../../../Legacy/Function/LegacyViewColumnOf.js";

import DiffLineChangeOf from "../../../Normalize/Selection/Function/DiffLineChangeOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

/** Handles `$acceptTextEditorDiffInformationChanged`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const Record = EditorEventRecordOf(Payload);

	const Modified = NormalizeUri(
		Record?.modifiedUri ??
			Record?.modified ??
			Record?.uri ??
			Record?.resource,
	);

	if (
		!Modified ||
		typeof Modified !== "object" ||
		typeof Modified.scheme !== "string" ||
		typeof Modified.path !== "string"
	) {
		return;
	}

	const Flow = EditorFlowStateOf(State);

	const Position = LegacyViewColumnOf(Record) ?? 0;

	const Editor = await AttachLegacyEditor(State, Flow, Modified, Position);

	if (!Editor) return;

	const Original = NormalizeUri(Record?.originalUri ?? Record?.original);

	const Changes = Array.isArray(Record?.changes) ? Record.changes : [];

	const DiffInfo =
		Original &&
		typeof Original === "object" &&
		typeof Original.scheme === "string" &&
		typeof Original.path === "string"
			? [
					{
						changes: Changes.map((Each: any) =>
							DiffLineChangeOf(Each, Method),
						),

						documentVersion:
							typeof Record?.documentVersion === "number" &&
							Number.isFinite(Record.documentVersion)
								? Record.documentVersion
								: 0,

						modified: Modified,

						original: Original,
					},
				]
			: undefined;

	Editor.DiffInfo = DiffInfo;

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorDiffInformation(Editor.Id, DiffInfo);
});
