/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Helper/Function/CheckboxUpdatesOf.ts: CheckboxUpdatesOf.
 *
 * @module Protocol/Reverse/Workbench/Helper/Function/CheckboxUpdatesOf
 */

import CallbackFirstOf from "./CallbackFirstOf.js";

/** Reads the checkbox update list (`[{ treeItemHandle, newState }]`). */

export default (Payload: any): any[] => {

	const Raw = CallbackFirstOf(Payload, 1, [
		"checkboxUpdates",

		"updates",

		"checkboxUpdate",
	]);

	if (Array.isArray(Raw)) return Raw;

	if (Raw && typeof Raw === "object") return [Raw];

	return [];
};
