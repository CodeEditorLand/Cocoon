/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/OnDidReceiveMessageRoute.ts: OnDidReceiveMessageRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/OnDidReceiveMessageRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import DeliverWebviewMessage from "../../../../../Webview/Function/DeliverWebviewMessage.js";

/** Builds the `$onDidReceiveMessage` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onMessage",

		Run: (Payload: any, State: ReverseState) =>
			DeliverWebviewMessage(Payload, State, "$onDidReceiveMessage"),

		Shape: "ExtHostWebviews",
	};
};
