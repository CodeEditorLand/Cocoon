/**
 * # Cocoon/Source/Protocol/Reverse/Inset/Function/OnDidReceiveMessageRoute.ts: OnDidReceiveMessageRoute.
 *
 * @module Protocol/Reverse/Inset/Function/OnDidReceiveMessageRoute
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import DeliverWebviewMessage from "../../Webview/Function/DeliverWebviewMessage.js";

import CallbackFirstOf from "../../Workbench/Helper/Function/CallbackFirstOf.js";

import CallbackHandleOf from "../../Workbench/Helper/Function/CallbackHandleOf.js";

import InsetMessageOf from "./InsetMessageOf.js";

import IsInsetMessagePayload from "./IsInsetMessagePayload.js";

/**
 * Shape-aware bare `$onDidReceiveMessage`: inset-marked payloads go to
 * `ExtHostEditorInsets.$onDidReceiveMessage`; everything else keeps the
 * existing `ExtHostWebviews.$onMessage` delivery.
 */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onMessage",

		Run: async (Payload: any, State: ReverseState) => {
			if (IsInsetMessagePayload(Payload)) {
				const Handle = CallbackHandleOf(
					CallbackFirstOf(Payload, 0, ["handle"]),

					"ExtHostEditorInsets$onDidReceiveMessage",
				);

				const Insets = ProxyOf(State, "ExtHostEditorInsets");

				await Insets.$onDidReceiveMessage(
					Handle,

					InsetMessageOf(Payload),
				);

				return undefined;
			}

			return DeliverWebviewMessage(
				Payload,

				State,

				"$onDidReceiveMessage",
			);
		},

		Shape: "ExtHostWebviews",
	};
};
