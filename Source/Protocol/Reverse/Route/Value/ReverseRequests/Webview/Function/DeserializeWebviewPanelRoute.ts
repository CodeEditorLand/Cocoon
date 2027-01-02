/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Webview/Function/DeserializeWebviewPanelRoute.ts: DeserializeWebviewPanelRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Webview/Function/DeserializeWebviewPanelRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import DeserializeWebviewPanelOf from "../../../../../Webview/Function/DeserializeWebviewPanelOf.js";
import NoteWebviewResolved from "../../../../../Webview/Function/NoteWebviewResolved.js";

/** Builds the `ExtHostWebviewPanels$deserializeWebviewPanel` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$deserializeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, InitData, Position, ViewType } =
				DeserializeWebviewPanelOf(
					Payload,

					"ExtHostWebviewPanels$deserializeWebviewPanel",
				);

			const Result = await ProxyOf(
				State,

				"ExtHostWebviewPanels",
			).$deserializeWebviewPanel(
				Handle,

				ViewType,

				InitData,

				Position,
			);

			NoteWebviewResolved(State, {
				Handle,

				Kind: "panel",

				Position,

				Title: InitData?.title ?? "",

				ViewType,
			});

			return Result;
		},

		Shape: "ExtHostWebviewPanels",
	};
};
