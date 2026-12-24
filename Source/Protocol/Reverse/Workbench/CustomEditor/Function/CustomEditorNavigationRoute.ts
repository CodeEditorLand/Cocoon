/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorNavigationRoute.ts: CustomEditorNavigationRoute.
 *
 * @module Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorNavigationRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import CustomEditorArgumentOf from "../../../CustomEditor/Function/CustomEditorArgumentOf.js";

import CustomEditorHandleOf from "../../../CustomEditor/Function/CustomEditorHandleOf.js";

import CustomEditorResourceOf from "../../../CustomEditor/Function/CustomEditorResourceOf.js";

import CustomEditorViewTypeOf from "../../../CustomEditor/Function/CustomEditorViewTypeOf.js";

/** Custom-editor navigation route (request). */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$resolveCustomTextEditorNavigation",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$resolveCustomTextEditorNavigation";

			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),

				Method,
			);

			const ViewType = CustomEditorViewTypeOf(
				CustomEditorArgumentOf(Payload, 1, "viewType"),

				Method,
			);

			const Resource = CustomEditorResourceOf(
				CustomEditorArgumentOf(Payload, 2, "resource") ??
					CustomEditorArgumentOf(Payload, 2, "uri"),

				Method,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			return CustomEditors.$resolveCustomTextEditorNavigation(
				Handle,

				ViewType,

				Resource,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostCustomEditors",
	};
};
