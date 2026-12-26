/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackProvideVisualizersRoute.ts: ExtHostCallbackProvideVisualizersRoute.
 *
 * @module Protocol/Reverse/Workbench/ExtHostCallback/Visualizer/Function/ExtHostCallbackProvideVisualizersRoute
 */

import type ReverseRoute from "../../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../../Core/Value/CancellationTokenStub.js";

import ExtHostCallbackArgumentOf from "../../Helper/Function/ExtHostCallbackArgumentOf.js";

import ExtHostCallbackTextOf from "../../Helper/Function/ExtHostCallbackTextOf.js";

/** Builds the `ExtHostDebugService.$provideDebugVisualizers` request route. */

export default (): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy: "$provideDebugVisualizers",

		Run: async (Payload: any, State: ReverseState) => {
			const ExtensionID = ExtHostCallbackTextOf(
				ExtHostCallbackArgumentOf(Payload, 0, "extensionId"),
			);

			const ID = ExtHostCallbackTextOf(
				ExtHostCallbackArgumentOf(Payload, 1, "id"),
			);

			const Context =
				ExtHostCallbackArgumentOf(Payload, 2, "context") ?? {};

			return ProxyOf(
				State,

				"ExtHostDebugService",
			).$provideDebugVisualizers(
				ExtensionID,

				ID,

				Context,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	};
};
