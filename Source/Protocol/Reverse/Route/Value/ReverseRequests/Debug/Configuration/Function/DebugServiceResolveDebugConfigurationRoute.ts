/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugServiceResolveDebugConfigurationRoute.ts: DebugServiceResolveDebugConfigurationRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugServiceResolveDebugConfigurationRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../../Core/Value/CancellationTokenStub.js";
import DebugResolveArgumentsOf from "../../../../../../Debug/Function/DebugResolveArgumentsOf.js";

/** Builds the `ExtHostDebugService$resolveDebugConfiguration` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$resolveDebugConfiguration",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, FolderURI, Configuration } =
				DebugResolveArgumentsOf(
					Payload,

					"ExtHostDebugService$resolveDebugConfiguration",
				);

			return ProxyOf(
				State,

				"ExtHostDebugService",
			).$resolveDebugConfiguration(
				Handle,

				FolderURI,

				Configuration,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	};
};
