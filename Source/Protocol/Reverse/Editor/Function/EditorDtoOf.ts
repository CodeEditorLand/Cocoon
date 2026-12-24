/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EditorDtoOf.ts: EditorDtoOf.
 *
 * @module Protocol/Reverse/Editor/Function/EditorDtoOf
 */

import EditorOptionsDtoOf from "../Normalize/Function/EditorOptionsDtoOf.js";

import RangeDtosOf from "../Normalize/Function/RangeDtosOf.js";

import SelectionDtosOf from "../Normalize/Function/SelectionDtosOf.js";

/** Builds the vanilla `addedEditors` DTO for one synthetic editor id. */

export default (Id: string, Uri: any, Position: number): any => {
	return {
		documentUri: Uri,

		editorPosition: Position,

		id: Id,

		options: EditorOptionsDtoOf({}),

		selections: SelectionDtosOf([]),

		visibleRanges: RangeDtosOf([]),
	};
};
