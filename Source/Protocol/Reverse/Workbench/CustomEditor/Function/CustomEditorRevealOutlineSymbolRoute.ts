/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorRevealOutlineSymbolRoute.ts: CustomEditorRevealOutlineSymbolRoute.
 *
 * @module Protocol/Reverse/Workbench/CustomEditor/Function/CustomEditorRevealOutlineSymbolRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CustomEditorArgumentOf from "../../../CustomEditor/Function/CustomEditorArgumentOf.js";

import CustomEditorHandleOf from "../../../CustomEditor/Function/CustomEditorHandleOf.js";

import CallbackBooleanOr from "../../Helper/Function/CallbackBooleanOr.js";

import CallbackNumberOr from "../../Helper/Function/CallbackNumberOr.js";

/** Custom-editor outline-symbol reveal route (request). */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$revealCustomEditorOutlineSymbol",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CustomEditorHandleOf(
				CustomEditorArgumentOf(Payload, 0, "handle"),

				"$revealCustomEditorOutlineSymbol",
			);

			const Version = CallbackNumberOr(
				CustomEditorArgumentOf(Payload, 1, "version"),

				0,
			);

			const Symbol = CallbackNumberOr(
				CustomEditorArgumentOf(Payload, 2, "symbol") ??
					CustomEditorArgumentOf(Payload, 2, "id"),

				0,
			);

			const PreserveFocus = CallbackBooleanOr(
				CustomEditorArgumentOf(Payload, 3, "preserveFocus"),

				false,
			);

			const CustomEditors = ProxyOf(State, "ExtHostCustomEditors");

			await CustomEditors.$revealCustomEditorOutlineSymbol(
				Handle,

				Version,

				Symbol,

				PreserveFocus,
			);
		},

		Shape: "ExtHostCustomEditors",
	};
};
