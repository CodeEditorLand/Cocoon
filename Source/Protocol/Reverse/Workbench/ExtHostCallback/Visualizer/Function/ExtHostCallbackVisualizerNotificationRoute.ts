/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackVisualizerNotificationRoute.ts: ExtHostCallbackVisualizerNotificationRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackVisualizerNotificationRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds one debug-visualizer notification route. */

export default (
	Method: string,

	Read: (Payload: any) => any,): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: Method,

		Run: async (Payload: any, State: ReverseState) => {
			const Debug = ProxyOf(State, "ExtHostDebugService");

			await Debug[Method](Read(Payload));

			return undefined;
		},

		Shape: "ExtHostDebugService",
	};
};
