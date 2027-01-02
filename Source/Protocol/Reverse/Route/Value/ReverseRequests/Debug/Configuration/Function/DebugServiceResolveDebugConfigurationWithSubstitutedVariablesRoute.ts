/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugServiceResolveDebugConfigurationWithSubstitutedVariablesRoute.ts: DebugServiceResolveDebugConfigurationWithSubstitutedVariablesRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugServiceResolveDebugConfigurationWithSubstitutedVariablesRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../../Core/Value/CancellationTokenStub.js";
import DebugResolveArgumentsOf from "../../../../../../Debug/Function/DebugResolveArgumentsOf.js";

/** Builds the `ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$resolveDebugConfigurationWithSubstitutedVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const { Handle, FolderURI, Configuration } =
				DebugResolveArgumentsOf(
					Payload,

					"ExtHostDebugService$resolveDebugConfigurationWithSubstitutedVariables",
				);

			return ProxyOf(
				State,

				"ExtHostDebugService",
			).$resolveDebugConfigurationWithSubstitutedVariables(
				Handle,

				FolderURI,

				Configuration,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostDebugService",
	};
};
