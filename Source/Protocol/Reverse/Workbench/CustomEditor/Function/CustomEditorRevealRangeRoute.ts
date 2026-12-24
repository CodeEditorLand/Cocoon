/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorRevealRangeRoute.ts: CustomEditorRevealRangeRoute.
 *
 * @module Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorRevealRangeRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import CustomEditorArgumentOf from "../../../CustomEditor/Function/CustomEditorArgumentOf.js";

import CustomEditorHandleOf from "../../../CustomEditor/Function/CustomEditorHandleOf.js";

import CallbackBooleanOr from "../../Helper/Function/CallbackBooleanOr.js";

/** Custom-editor range reveal route (request). */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$revealCustomTextEditorRange",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),

				"$revealCustomTextEditorRange",
			);

			const Range = CustomEditorArgumentOf(Payload, 1, "range");

			const Selection = CustomEditorArgumentOf(
				Payload,

				2,

				"selection",
			);

			const PreserveFocus = CallbackBooleanOr(
				CustomEditorArgumentOf(Payload, 3, "preserveFocus"),

				false,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$revealCustomTextEditorRange(
				Handle,

				Range,

				Selection,

				PreserveFocus,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostCustomEditors",
	};
};
