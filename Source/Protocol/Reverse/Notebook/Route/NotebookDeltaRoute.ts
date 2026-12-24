/**
 * # Cocoon/Source/Protocol/Reverse/Notebook/Route/NotebookDeltaRoute.ts: NotebookDeltaRoute.
 *
 * @module Protocol/Reverse/Notebook/Route/NotebookDeltaRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the shared notebook document/editor delta notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptDocumentAndEditorsDelta",

		Run: async (Payload: any, State: ReverseState) => {
			const Delta = Payload?.value ?? Payload;

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			await Notebook.$acceptDocumentAndEditorsDelta({ value: Delta });

			return undefined;
		},

		Shape: "ExtHostNotebook",
	};
};
