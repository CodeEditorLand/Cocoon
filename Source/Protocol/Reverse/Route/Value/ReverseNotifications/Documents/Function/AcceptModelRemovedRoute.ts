/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/AcceptModelRemovedRoute.ts: AcceptModelRemovedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/AcceptModelRemovedRoute
 */

import { MarkRelayedDocumentRemoved } from "../../../../../../Server/Function/ExtHost/DocumentRelayReadiness.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import DocumentKeyOf from "../../../../../Documents/Function/DocumentKeyOf.js";
import DocumentURIOf from "../../../../../Documents/Function/DocumentURIOf.js";

/** Builds the `$acceptModelRemoved` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const URI = DocumentURIOf(Payload, "$acceptModelRemoved");

			State.Documents.delete(DocumentKeyOf(URI));

			await ProxyOf(
				State,

				"ExtHostDocumentsAndEditors",
			).$acceptDocumentsAndEditorsDelta({
				removedDocuments: [URI],
			});

			MarkRelayedDocumentRemoved(URI);

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	};
};
