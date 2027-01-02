/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptVisibleRangesChangedRoute.ts: AcceptVisibleRangesChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptVisibleRangesChangedRoute
 */

import RangeDTOsOf from "../../../../../../EditorFlow/Normalize/Selection/Function/RangeDTOsOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import EditorEventRecordOf from "../../../../../Editor/Function/EditorEventRecordOf.js";
import EditorEventURIOf from "../../../../../Editor/Function/EditorEventURIOf.js";
import EditorPositionOf from "../../../../../Editor/Function/EditorPositionOf.js";
import EnsureEditorForURI from "../../../../../Editor/Function/EnsureEditorForURI.js";

/** Builds the `$acceptVisibleRangesChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptEditorPropertiesChanged",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const EditorID = await EnsureEditorForURI(
				State,

				EditorEventURIOf(
					Record,

					"$acceptVisibleRangesChanged",
				),

				EditorPositionOf(Record),
			);

			if (EditorID === undefined) return undefined;

			await ProxyOf(
				State,

				"ExtHostEditors",
			).$acceptEditorPropertiesChanged(EditorID, {
				visibleRanges: RangeDTOsOf(
					Record?.visibleRanges ?? Record?.ranges,
				),
			});

			return undefined;
		},

		Shape: "ExtHostEditors",
	};
};
