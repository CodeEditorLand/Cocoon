/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/DocumentWillSaveRoute.ts: DocumentWillSaveRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Documents/Function/DocumentWillSaveRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";
import DocumentURIOf from "../../../../../Documents/Function/DocumentURIOf.js";

/** Builds the `document.willSave` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$participateInSave",

		Run: async (Payload: any, State: ReverseState) => {
			const URI = DocumentURIOf(Payload, "document.willSave");

			const Reason =
				typeof Payload?.reason === "number" &&
				Number.isFinite(Payload.reason)
					? Payload.reason
					: 1;

			// Upstream separates text-document save participants from notebook
			// save participants. Mountain's save flows classify the saved URI
			// against its open notebook documents and set `notebook: true` for
			// a notebook; the vanilla `ExtHostNotebookDocumentSaveParticipant`
			// fires `onWillSaveNotebookDocument` listeners and throws when the
			// URI is not an open notebook document, so it is only reached for
			// classified notebook payloads. Text saves keep the existing
			// `ExtHostDocumentSaveParticipant.$participateInSave(uri, reason)`
			// call unchanged.
			if (Payload?.notebook === true) {
				await ProxyOf(
					State,

					"ExtHostNotebookDocumentSaveParticipant",
				).$participateInSave(URI, Reason, CancellationTokenStub);

				return undefined;
			}

			await ProxyOf(
				State,

				"ExtHostDocumentSaveParticipant",
			).$participateInSave(URI, Reason);

			return undefined;
		},

		Shape: "ExtHostDocumentSaveParticipant",
	};
};
