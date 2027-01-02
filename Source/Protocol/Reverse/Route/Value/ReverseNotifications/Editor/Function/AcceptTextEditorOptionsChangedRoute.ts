/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptTextEditorOptionsChangedRoute.ts: AcceptTextEditorOptionsChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptTextEditorOptionsChangedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import EditorEventRecordOf from "../../../../../Editor/Function/EditorEventRecordOf.js";
import EditorEventURIOf from "../../../../../Editor/Function/EditorEventURIOf.js";
import EditorPositionOf from "../../../../../Editor/Function/EditorPositionOf.js";
import EnsureEditorForURI from "../../../../../Editor/Function/EnsureEditorForURI.js";
import EditorOptionsDTOOf from "../../../../../Editor/Normalize/Function/EditorOptionsDTOOf.js";

/** Builds the `$acceptTextEditorOptionsChanged` reverse notification route. */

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

					"$acceptTextEditorOptionsChanged",
				),

				EditorPositionOf(Record),
			);

			if (EditorID === undefined) return undefined;

			await ProxyOf(
				State,

				"ExtHostEditors",
			).$acceptEditorPropertiesChanged(EditorID, {
				options: EditorOptionsDTOOf(Record?.options ?? Record),
			});

			return undefined;
		},

		Shape: "ExtHostEditors",
	};
};
