/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackResolveVisualizerRoute.ts: ExtHostCallbackResolveVisualizerRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackResolveVisualizerRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../../Core/Value/CancellationTokenStub.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

/** Builds the `ExtHostDebugService.$resolveDebugVisualizer` request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$resolveDebugVisualizer",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = ExtHostCallbackArgumentOf(Payload, 0, "id");

			const Debug = ProxyOf(State, "ExtHostDebugService");

			return Debug.$resolveDebugVisualizer(Id, CancellationTokenStub);
		},

		Shape: "ExtHostDebugService",
	};
};
