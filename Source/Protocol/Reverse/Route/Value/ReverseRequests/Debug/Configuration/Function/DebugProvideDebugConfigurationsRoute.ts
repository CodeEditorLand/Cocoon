/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugProvideDebugConfigurationsRoute.ts: DebugProvideDebugConfigurationsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugProvideDebugConfigurationsRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../../Core/Value/CancellationTokenStub.js";
import DebugConfigurationsArgumentsOf from "../../../../../../Debug/Function/DebugConfigurationsArgumentsOf.js";

/** Builds the `ExtHostDebug$provideDebugConfigurations` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$provideDebugConfigurations",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, FolderURI } = DebugConfigurationsArgumentsOf(
				Payload,

				"ExtHostDebug$provideDebugConfigurations",
			);

			return ProxyOf(
				State,

				"ExtHostDebugService",
			).$provideDebugConfigurations(
				Handle,

				FolderURI,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	};
};
