/**
 * # Cocoon/Source/Protocol/EditorFlow/Handler/Editor/Function/HandleEditorPropertiesChanged.ts: HandleEditorPropertiesChanged.
 *
 * @module Protocol/EditorFlow/Handler/Editor/Function/HandleEditorPropertiesChanged
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseState from "../../../../Reverse/Contract/Interface/ReverseState.js";

import RequireEditor from "../../../Editor/Function/RequireEditor.js";

import TransitionEditor from "../../../Editor/Function/TransitionEditor.js";

import EditorOptionsDTOOf from "../../../Normalize/Selection/Function/EditorOptionsDTOOf.js";

import RangeDTOsOf from "../../../Normalize/Selection/Function/RangeDTOsOf.js";

import SelectionDTOsOf from "../../../Normalize/Selection/Function/SelectionDTOsOf.js";

import EditorFlowStateOf from "../../../State/Function/EditorFlowStateOf.js";

import ProxyOf from "../../../State/Function/ProxyOf.js";

import ParsePropertiesPayload from "../../Parse/Function/ParsePropertiesPayload.js";

/** Handles vanilla `ExtHostEditors$acceptEditorPropertiesChanged`. */

export default async (
	Payload: any,

	State: ReverseState,

	Method: string,
): Promise<void> => {

	const { ID, Props } = ParsePropertiesPayload(Payload, Method);

	const Editor = RequireEditor(EditorFlowStateOf(State), ID, Method);

	const Out: any = {};

	if (Props.options !== undefined) {
		Editor.Options = EditorOptionsDTOOf(Props.options, Editor.Options);

		Out.options = Editor.Options;
	}

	if (Props.selections !== undefined) {
		const RawSelections = Props.selections;

		const Selections = SelectionDTOsOf(
			Array.isArray(RawSelections)
				? RawSelections
				: (RawSelections?.selections ?? []),
		);

		Editor.Selections = Selections;

		const SourceRaw = RawSelections?.source ?? Props.source;

		Out.selections =
			typeof SourceRaw === "string" && SourceRaw.length > 0
				? { selections: Selections, source: SourceRaw }

				: { selections: Selections };
	}

	if (Props.visibleRanges !== undefined) {
		Editor.VisibleRanges = RangeDTOsOf(Props.visibleRanges);

		Out.visibleRanges = Editor.VisibleRanges;
	}

	if (Object.keys(Out).length === 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:EmptyEditorProperties:${Method}:${ID}`,
		);
	}

	TransitionEditor(Editor, "PropertiesChanged", Method);

	await ProxyOf(State, "ExtHostEditors").$acceptEditorPropertiesChanged(
		ID,

		Out,
	);
};
