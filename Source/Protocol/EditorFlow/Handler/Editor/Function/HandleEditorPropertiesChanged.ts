/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleEditorPropertiesChanged.ts: HandleEditorPropertiesChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleEditorPropertiesChanged
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import RequireEditor from "../../../Editor/Function/RequireEditor.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import EditorOptionsDtoOf from "../../../Normalize/Selection/Function/EditorOptionsDtoOf.js";

import RangeDtosOf from "../../../Normalize/Selection/Function/RangeDtosOf.js";

import SelectionDtosOf from "../../../Normalize/Selection/Function/SelectionDtosOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

import ParsePropertiesPayload from "../../Parse/Function/ParsePropertiesPayload.js";

/** Handles vanilla `ExtHostEditors$acceptEditorPropertiesChanged`. */

export default (async (
	Payload: any,

	State: ReverseState,

	Method: string,): Promise<void> => {
	const { Id, Props } = ParsePropertiesPayload(Payload, Method);

	const Flow = EditorFlowStateOf(State);

	const Editor = RequireEditor(Flow, Id, Method);

	const Out: any = {};

	if (Props.options !== undefined) {
		Editor.Options = EditorOptionsDtoOf(Props.options, Editor.Options);

		Out.options = Editor.Options;
	}

	if (Props.selections !== undefined) {
		const RawSelections = Props.selections;

		const List = Array.isArray(RawSelections)
			? RawSelections
			: (RawSelections?.selections ?? []);

		const Selections = SelectionDtosOf(List);

		Editor.Selections = Selections;

		const SourceRaw = RawSelections?.source ?? Props.source;

		Out.selections =
			typeof SourceRaw === "string" && SourceRaw.length > 0
				? { selections: Selections, source: SourceRaw }
				: { selections: Selections };
	}

	if (Props.visibleRanges !== undefined) {
		Editor.VisibleRanges = RangeDtosOf(Props.visibleRanges);

		Out.visibleRanges = Editor.VisibleRanges;
	}

	if (Object.keys(Out).length === 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:EmptyEditorProperties:${Method}:${Id}`,
		);
	}

	TransitionEditor(Editor, "PropertiesChanged", Method);

	const Editors = ProxyOf(State, "ExtHostEditors");

	await Editors.$acceptEditorPropertiesChanged(Id, Out);
});
