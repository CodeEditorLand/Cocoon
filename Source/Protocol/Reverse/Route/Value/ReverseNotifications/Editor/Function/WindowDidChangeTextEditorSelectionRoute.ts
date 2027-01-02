/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/WindowDidChangeTextEditorSelectionRoute.ts: WindowDidChangeTextEditorSelectionRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/WindowDidChangeTextEditorSelectionRoute
 */

import SelectionDTOsOf from "../../../../../../EditorFlow/Normalize/Selection/Function/SelectionDTOsOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import EditorEventRecordOf from "../../../../../Editor/Function/EditorEventRecordOf.js";
import EditorEventURIOf from "../../../../../Editor/Function/EditorEventURIOf.js";
import EditorPositionOf from "../../../../../Editor/Function/EditorPositionOf.js";
import EnsureEditorForURI from "../../../../../Editor/Function/EnsureEditorForURI.js";

/** Builds the `window.didChangeTextEditorSelection` reverse notification route. */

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

					"window.didChangeTextEditorSelection",
				),

				EditorPositionOf(Record),
			);

			if (EditorID === undefined) return undefined;

			const Editors = ProxyOf(State, "ExtHostEditors");

			await Editors.$acceptEditorPropertiesChanged(EditorID, {
				selections: {
					selections: SelectionDTOsOf(
						Record?.selections ?? Record?.selection,
					),
				},
			});

			if (typeof Record?.viewColumn === "number") {
				await Editors.$acceptEditorPositionData({
					[EditorID]: EditorPositionOf(Record),
				});
			}

			return undefined;
		},

		Shape: "ExtHostEditors",
	};
};
