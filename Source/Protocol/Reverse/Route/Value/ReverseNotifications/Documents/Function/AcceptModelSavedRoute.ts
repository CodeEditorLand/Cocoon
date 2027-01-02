/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/AcceptModelSavedRoute.ts: AcceptModelSavedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/AcceptModelSavedRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import DocumentURIOf from "../../../../../Documents/Function/DocumentURIOf.js";

/** Builds the `$acceptModelSaved` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptModelSaved",

		Run: async (Payload: any, State: ReverseState) => {
			const URI = DocumentURIOf(Payload, "$acceptModelSaved");

			await ProxyOf(State, "ExtHostDocuments").$acceptModelSaved(URI);

			return undefined;
		},

		Shape: "ExtHostDocuments",
	};
};
