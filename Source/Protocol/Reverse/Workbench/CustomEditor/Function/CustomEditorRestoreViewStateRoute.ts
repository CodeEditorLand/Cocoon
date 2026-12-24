/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorRestoreViewStateRoute.ts: CustomEditorRestoreViewStateRoute.
 *
 * @module Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorRestoreViewStateRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import CustomEditorArgumentOf from "../../../CustomEditor/Function/CustomEditorArgumentOf.js";

import CustomEditorHandleOf from "../../../CustomEditor/Function/CustomEditorHandleOf.js";

import CallbackNumberOr from "../../Helper/Function/CallbackNumberOr.js";

/** Custom-editor view-state restore route (request). */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$restoreCustomTextEditorViewState",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),

				"$restoreCustomTextEditorViewState",
			);

			const StateId = CallbackNumberOr(
				CustomEditorArgumentOf(Payload, 1, "stateId"),

				0,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$restoreCustomTextEditorViewState(
				Handle,

				StateId,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostCustomEditors",
	};
};
