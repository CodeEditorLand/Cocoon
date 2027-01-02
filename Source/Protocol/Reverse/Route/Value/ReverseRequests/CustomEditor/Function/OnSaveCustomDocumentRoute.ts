/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/CustomEditor/Function/OnSaveCustomDocumentRoute.ts: OnSaveCustomDocumentRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/CustomEditor/Function/OnSaveCustomDocumentRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";
import CustomEditorDocumentOf from "../../../../../CustomEditor/Function/CustomEditorDocumentOf.js";

/** Builds the `ExtHostCustomEditors$onSaveCustomDocument` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$onSave",

		Run: async (Payload: any, State: ReverseState) => {
			const { Resource, ViewType } = CustomEditorDocumentOf(
				Payload,

				"ExtHostCustomEditors$onSaveCustomDocument",
			);

			await ProxyOf(State, "ExtHostCustomEditors").$onSave(
				Resource,

				ViewType,

				CancellationTokenStub,
			);

			return undefined;
		},

		Shape: "ExtHostCustomEditors",
	};
};
