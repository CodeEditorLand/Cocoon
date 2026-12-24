/**
 * # Cocoon/Source/Protocol/Reverse/Inset/Function/InsetMessageRoute.ts: InsetMessageRoute.
 *
 * @module Protocol/Reverse/Inset/Function/InsetMessageRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CallbackFirstOf from "../../Workbench/Helper/Function/CallbackFirstOf.js";

import CallbackHandleOf from "../../Workbench/Helper/Function/CallbackHandleOf.js";

import InsetMessageOf from "./InsetMessageOf.js";

/** Builds the `ExtHostEditorInsets.$onDidReceiveMessage(handle, message)` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onDidReceiveMessage",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = CallbackHandleOf(
				CallbackFirstOf(Payload, 0, ["handle"]),

				"ExtHostEditorInsets$onDidReceiveMessage",
			);

			const Insets = ProxyOf(State, "ExtHostEditorInsets");

			await Insets.$onDidReceiveMessage(
				Handle,

				InsetMessageOf(Payload),
			);
		},

		Shape: "ExtHostEditorInsets",
	};
};
