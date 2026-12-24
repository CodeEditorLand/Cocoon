/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorReleaseViewStateRoute.ts: CustomEditorReleaseViewStateRoute.
 *
 * @module Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorReleaseViewStateRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CustomEditorArgumentOf from "../../../CustomEditor/Function/CustomEditorArgumentOf.js";

import CustomEditorHandleOf from "../../../CustomEditor/Function/CustomEditorHandleOf.js";

import CallbackNumberOr from "../../Helper/Function/CallbackNumberOr.js";

/** Custom-editor view-state release route (notification). */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$releaseCustomTextEditorViewState",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),

				"$releaseCustomTextEditorViewState",
			);

			const StateId = CallbackNumberOr(
				CustomEditorArgumentOf(Payload, 1, "stateId"),

				0,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			CustomEditors.$releaseCustomTextEditorViewState(Handle, StateId);
		},

		Shape: "ExtHostCustomEditors",
	};
};
