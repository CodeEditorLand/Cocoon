/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackEditVisualizerRoute.ts: ExtHostCallbackEditVisualizerRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackEditVisualizerRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

/** Builds the `ExtHostDebugService.$editVisualizerTreeItem` request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$editVisualizerTreeItem",

		Run: async (Payload: any, State: ReverseState) => {
			const Element = ExtHostCallbackArgumentOf(Payload, 0, "element");

			const Value = ExtHostCallbackArgumentOf(Payload, 1, "value");

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$editVisualizerTreeItem(Element, Value);
		},

		Shape: "ExtHostDebugService",
	};
};
