/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/WebviewViewStateRoute.ts: WebviewViewStateRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/WebviewViewStateRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import PanelPosition from "../../../../../Core/Dispatch/Function/PanelPosition.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import HandleOf from "../../../../../Core/Identity/Function/HandleOf.js";
import HasViewID from "../../../../../Core/Identity/Function/HasViewID.js";
import NoteWebviewViewState from "../../../../../Webview/Function/NoteWebviewViewState.js";

/** Builds the `webview.viewState` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: (Payload: any) =>
			HasViewID(Payload)
				? "$onDidChangeWebviewViewVisibility"
				: "$onDidChangeWebviewPanelViewStates",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = HandleOf(Payload, "webview.viewState");

			const Visible = Boolean(Payload?.visible);

			NoteWebviewViewState(State, Handle, {
				Active: Boolean(Payload?.active),

				Kind: HasViewID(Payload) ? "view" : "panel",

				Position: PanelPosition(Payload),

				ViewID: HasViewID(Payload)
					? String(Payload?.viewId ?? Payload?.viewType ?? "")
					: undefined,

				Visible,
			});

			if (HasViewID(Payload)) {
				const Key = String(Handle);

				if (!State.ResolvedViews.has(Key)) {
					State.PendingVisibility.set(Key, Visible);

					return undefined;
				}

				await ProxyOf(
					State,

					"ExtHostWebviewViews",
				).$onDidChangeWebviewViewVisibility(Handle, Visible);

				return undefined;
			}

			await ProxyOf(
				State,

				"ExtHostWebviewPanels",
			).$onDidChangeWebviewPanelViewStates({
				[String(Handle)]: {
					active: Boolean(Payload?.active),

					position: PanelPosition(Payload),

					visible: Visible,
				},
			});

			return undefined;
		},

		Shape: (Payload: any) =>
			HasViewID(Payload) ? "ExtHostWebviewViews" : "ExtHostWebviewPanels",
	};
};
