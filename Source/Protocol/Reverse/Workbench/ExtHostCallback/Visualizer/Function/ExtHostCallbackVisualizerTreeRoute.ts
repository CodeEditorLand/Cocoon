/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackVisualizerTreeRoute.ts: ExtHostCallbackVisualizerTreeRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackVisualizerTreeRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

/** Builds a two-argument visualizer tree request route. */

export default (
	Method: string,

	FirstKey: string,): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: Method,

		Run: async (Payload: any, State: ReverseState) => {
			const First = ExtHostCallbackArgumentOf(Payload, 0, FirstKey);

			const Second = ExtHostCallbackArgumentOf(Payload, 1, "element");

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug[Method](First, Second);
		},

		Shape: "ExtHostDebugService",
	};
};
