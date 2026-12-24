/**
 * # Cocoon/Source/Protocol/Reverse/Inset/Function/InsetDisposeRoute.ts: InsetDisposeRoute.
 *
 * @module Protocol/Reverse/Inset/Function/InsetDisposeRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CallbackFirstOf from "../../Workbench/Helper/Function/CallbackFirstOf.js";

import CallbackHandleOf from "../../Workbench/Helper/Function/CallbackHandleOf.js";

/** Builds the `ExtHostEditorInsets.$onDidDispose(handle)` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidDispose",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CallbackHandleOf(
				CallbackFirstOf(Payload, 0, ["handle"]),

				"ExtHostEditorInsets$onDidDispose",
			);

			const Insets = ProxyOf(State, "ExtHostEditorInsets");

			await Insets.$onDidDispose(Handle);
		},

		Shape: "ExtHostEditorInsets",
	};
};
