/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptTextEditorViewColumnChangedRoute.ts: AcceptTextEditorViewColumnChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptTextEditorViewColumnChangedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import EditorEventRecordOf from "../../../../../Editor/Function/EditorEventRecordOf.js";
import EditorEventURIOf from "../../../../../Editor/Function/EditorEventURIOf.js";
import EditorPositionOf from "../../../../../Editor/Function/EditorPositionOf.js";
import EnsureEditorForURI from "../../../../../Editor/Function/EnsureEditorForURI.js";

/** Builds the `$acceptTextEditorViewColumnChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptEditorPositionData",

		Run: async (Payload: any, State: ReverseState) => {
			const Record = EditorEventRecordOf(Payload);

			const EditorID = await EnsureEditorForURI(
				State,

				EditorEventURIOf(
					Record,

					"$acceptTextEditorViewColumnChanged",
				),

				EditorPositionOf(Record),
			);

			if (EditorID === undefined) return undefined;

			await ProxyOf(State, "ExtHostEditors").$acceptEditorPositionData({
				[EditorID]: EditorPositionOf(Record),
			});

			return undefined;
		},

		Shape: "ExtHostEditors",
	};
};
