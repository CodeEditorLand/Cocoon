/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorNavigationDisposeRoute.ts: CustomEditorNavigationDisposeRoute.
 *
 * @module Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorNavigationDisposeRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CustomEditorArgumentOf from "../../../CustomEditor/Function/CustomEditorArgumentOf.js";

import CustomEditorHandleOf from "../../../CustomEditor/Function/CustomEditorHandleOf.js";

/** Custom-editor navigation disposal route (notification). */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$disposeCustomTextEditorNavigation",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),

				"$disposeCustomTextEditorNavigation",
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$disposeCustomTextEditorNavigation(Handle);
		},

		Shape: "ExtHostCustomEditors",
	};
};
