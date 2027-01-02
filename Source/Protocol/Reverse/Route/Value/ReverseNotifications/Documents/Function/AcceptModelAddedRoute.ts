/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/AcceptModelAddedRoute.ts: AcceptModelAddedRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/AcceptModelAddedRoute
 */

import { MarkRelayedDocumentAdded } from "../../../../../../Server/Function/ExtHost/DocumentRelayReadiness.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import AddedDocumentOf from "../../../../../Documents/Function/AddedDocumentOf.js";
import DocumentKeyOf from "../../../../../Documents/Function/DocumentKeyOf.js";

/** Builds the `$acceptModelAdded` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptDocumentsAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Document = AddedDocumentOf(
				Payload,

				"$acceptModelAdded",
			);

			State.Documents.set(DocumentKeyOf(Document.uri), [
				...Document.lines,
			]);

			await ProxyOf(
				State,

				"ExtHostDocumentsAndEditors",
			).$acceptDocumentsAndEditorsDelta({
				addedDocuments: [Document],
			});

			MarkRelayedDocumentAdded(Document.uri);

			return undefined;
		},

		Shape: "ExtHostDocumentsAndEditors",
	};
};
