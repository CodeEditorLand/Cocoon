/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptVisibleEditorsChangedRoute.ts: AcceptVisibleEditorsChangedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Editor/Function/AcceptVisibleEditorsChangedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import SyncVisibleEditors from "../../../../../Editor/Function/SyncVisibleEditors.js";
import VisibleEditorURIsOf from "../../../../../Editor/Function/VisibleEditorURIsOf.js";

/** Builds the `$acceptVisibleEditorsChanged` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			await SyncVisibleEditors(State, VisibleEditorURIsOf(Payload));

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	};
};
