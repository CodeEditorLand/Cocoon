/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/WebviewDisposeRoute.ts: WebviewDisposeRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/WebviewDisposeRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import HandleOf from "../../../../../Core/Identity/Function/HandleOf.js";
import HasViewID from "../../../../../Core/Identity/Function/HasViewID.js";
import NoteWebviewDisposed from "../../../../../Webview/Function/NoteWebviewDisposed.js";

/** Builds the `webview.dispose` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: (Payload: any) =>
			HasViewID(Payload)
				? "$disposeWebviewView"
				: "$onDidDisposeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const Handle = HandleOf(Payload, "webview.dispose");

			const Key = String(Handle);

			NoteWebviewDisposed(State, Handle, HasViewID(Payload));

			if (HasViewID(Payload)) {
				if (!State.ResolvedViews.has(Key)) {
					State.PendingDispose.add(Key);

					State.PendingVisibility.delete(Key);

					return undefined;
				}

				await ProxyOf(State, "ExtHostWebviewViews").$disposeWebviewView(
					Handle,
				);

				State.ResolvedViews.delete(Key);

				State.PendingVisibility.delete(Key);

				State.PendingDispose.delete(Key);

				return undefined;
			}

			await ProxyOf(
				State,

				"ExtHostWebviewPanels",
			).$onDidDisposeWebviewPanel(Handle);

			return undefined;
		},

		Shape: (Payload: any) =>
			HasViewID(Payload) ? "ExtHostWebviewViews" : "ExtHostWebviewPanels",
	};
};
