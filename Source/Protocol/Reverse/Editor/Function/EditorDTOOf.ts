/**
 * # Cocoon/Source/Protocol/Reverse/Editor/Function/EditorDTOOf.ts: EditorDTOOf.
 *
 * @module Protocol/Reverse/Editor/Function/EditorDTOOf
 */

import EditorOptionsDTOOf from "../Normalize/Function/EditorOptionsDTOOf.js";

import RangeDTOsOf from "../../../EditorFlow/Normalize/Selection/Function/RangeDTOsOf.js";

import SelectionDTOsOf from "../../../EditorFlow/Normalize/Selection/Function/SelectionDTOsOf.js";

/** Builds the vanilla `addedEditors` DTO for one synthetic editor id. */

export default (ID: string, URI: any, Position: number): any => {

	return {
		documentUri: URI,

		editorPosition: Position,

		id: ID,

		options: EditorOptionsDTOOf({}),

		selections: SelectionDTOsOf([]),

		visibleRanges: RangeDTOsOf([]),
	};
};
