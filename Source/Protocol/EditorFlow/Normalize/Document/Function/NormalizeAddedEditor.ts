/**
 * # Cocoon/Source/Protocol/EditorFlow/Normalize/Document/Function/NormalizeAddedEditor.ts: NormalizeAddedEditor.
 *
 * @module Protocol/EditorFlow/Normalize/Document/Function/NormalizeAddedEditor
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type EditorFlowDocument from "../../../Contract/Interface/EditorFlowDocument.js";

import type EditorFlowEditor from "../../../Contract/Interface/EditorFlowEditor.js";

import EditorIdOf from "../../Editor/Function/EditorIdOf.js";

import KeyOf from "../../Editor/Function/KeyOf.js";

import NormalizeEditorPosition from "../../Editor/Function/NormalizeEditorPosition.js";

import NormalizeRequiredUri from "../../Editor/Function/NormalizeRequiredUri.js";

import UriLabelOf from "../../Editor/Function/UriLabelOf.js";

import EditorOptionsDtoOf from "../../Selection/Function/EditorOptionsDtoOf.js";

import RangeDtosOf from "../../Selection/Function/RangeDtosOf.js";

import SelectionDtosOf from "../../Selection/Function/SelectionDtosOf.js";

/** Normalizes one vanilla `addedEditors` entry. */

export default (
	Raw: any,

	Method: string,

	NextEditors: Map<string, EditorFlowEditor>,

	NextDocuments: Map<string, EditorFlowDocument>,
): EditorFlowEditor => {
	if (!Raw || typeof Raw !== "object" || Array.isArray(Raw)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingEditor:${Method}`,
		);
	}

	const Id = EditorIdOf(Raw.id ?? Raw.editorId, Method);

	if (NextEditors.has(Id)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:DuplicateEditor:${Method}:${Id}`,
		);
	}

	const Uri = NormalizeRequiredUri(
		Raw.documentUri ?? Raw.uri ?? Raw.resource,

		Method,
	);

	const Key = KeyOf(Uri);

	if (!NextDocuments.has(Key)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:UnknownDocument:${Method}:${UriLabelOf(Uri)}`,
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

		Id,

		Key,

		Options: EditorOptionsDtoOf(Raw.options),

		Phase: "EditorAttached",

		Selections: SelectionDtosOf(SelectionsRaw),

		Uri,

		ViewColumn: NormalizeEditorPosition(
			Raw.editorPosition ?? Raw.viewColumn ?? Raw.position,

			Method,

			Id,
		),

		VisibleRanges: RangeDtosOf(Raw.visibleRanges),
	};
};
