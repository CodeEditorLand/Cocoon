/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Document/Function/NormalizeAddedEditor.ts: NormalizeAddedEditor.
 *
 * @module Protocol/EditorFlow/Normalize/Document/Function/NormalizeAddedEditor
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type EditorFlowDocument from "../../../Contract/Interface/EditorFlowDocument.js";

import type EditorFlowEditor from "../../../Contract/Interface/EditorFlowEditor.js";

import EditorIDOf from "../../Editor/Function/EditorIDOf.js";

import KeyOf from "../../../../Reverse/Documents/Function/DocumentKeyOf.js";

import NormalizeEditorPosition from "../../Editor/Function/NormalizeEditorPosition.js";

import NormalizeRequiredURI from "../../../../Reverse/Documents/Function/RequiredURIOf.js";

import URILabelOf from "../../Editor/Function/URILabelOf.js";

import EditorOptionsDTOOf from "../../Selection/Function/EditorOptionsDTOOf.js";

import RangeDTOsOf from "../../Selection/Function/RangeDTOsOf.js";

import SelectionDTOsOf from "../../Selection/Function/SelectionDTOsOf.js";

/** Normalizes one vanilla `addedEditors` entry. */

export default (
	Raw: any,

	Method: string,

	NextEditors: Map<string, EditorFlowEditor>,

	NextDocuments: Map<string, EditorFlowDocument>,
): EditorFlowEditor => {

	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditor:${Method}`,
		);
	}

	const ID = EditorIDOf(Raw.id ?? Raw.editorId, Method);

	if (NextEditors.has(ID)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:DuplicateEditor:${Method}:${ID}`,
		);
	}

	const URI = NormalizeRequiredURI(
		Raw.documentUri ?? Raw.uri ?? Raw.resource,

		Method,
	);

	const Key = KeyOf(URI);

	if (!NextDocuments.has(Key)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownDocument:${Method}:${URILabelOf(URI)}`,
		);
	}

	const SelectionsRaw =
		Raw.selections &&
		!Array.isArray(Raw.selections) &&
		Array.isArray(Raw.selections.selections)

			? Raw.selections.selections
			: Raw.selections;

	return {
		DiffInfo: undefined,

		History: ["DocumentOpened", "EditorAttached"],

		ID,

		Key,

		Options: EditorOptionsDTOOf(Raw.options),

		Phase: "EditorAttached",

		Selections: SelectionDTOsOf(SelectionsRaw),

		URI,

		ViewColumn: NormalizeEditorPosition(
			Raw.editorPosition ?? Raw.viewColumn ?? Raw.position,

			Method,

			ID,
		),

		VisibleRanges: RangeDTOsOf(Raw.visibleRanges),
	};
};
