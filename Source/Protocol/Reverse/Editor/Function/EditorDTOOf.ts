/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EditorDTOOf.ts: EditorDTOOf.
 *
 * @module Protocol/Reverse/Editor/Function/EditorDTOOf
 */

import EditorOptionsDTOOf from "../Normalize/Function/EditorOptionsDTOOf.js";

import RangeDTOsOf from "../Normalize/Function/RangeDTOsOf.js";

import SelectionDTOsOf from "../Normalize/Function/SelectionDTOsOf.js";

/** Builds the vanilla `addedEditors` DTO for one synthetic editor id. */

export default (ID: string, Uri: any, Position: number): any => {

	return {
		documentUri: Uri,

		editorPosition: Position,

		id: ID,

		options: EditorOptionsDTOOf({}),

		selections: SelectionDTOsOf([]),

		visibleRanges: RangeDTOsOf([]),
	};
};
