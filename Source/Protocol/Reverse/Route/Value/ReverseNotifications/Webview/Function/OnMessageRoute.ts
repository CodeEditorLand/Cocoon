/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/OnMessageRoute.ts: OnMessageRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Webview/Function/OnMessageRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import DeliverWebviewMessage from "../../../../../Webview/Function/DeliverWebviewMessage.js";

/** Builds the `$onMessage` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$onMessage",

		Run: (Payload: any, State: ReverseState) =>
			DeliverWebviewMessage(Payload, State, "$onMessage"),

		Shape: "ExtHostWebviews",
	};
};
