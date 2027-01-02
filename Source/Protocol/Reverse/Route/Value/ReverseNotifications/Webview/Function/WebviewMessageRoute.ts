/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/WebviewMessageRoute.ts: WebviewMessageRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/WebviewMessageRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import DeliverWebviewMessage from "../../../../../Webview/Function/DeliverWebviewMessage.js";

/** Builds the `webview.message` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onMessage",

		Run: (Payload: any, State: ReverseState) =>
			DeliverWebviewMessage(Payload, State, "webview.message"),

		Shape: "ExtHostWebviews",
	};
};
