/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugServiceSubstituteVariablesRoute.ts: DebugServiceSubstituteVariablesRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Configuration/Function/DebugServiceSubstituteVariablesRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import DebugSubstituteArgumentsOf from "../../../../../../Debug/Function/DebugSubstituteArgumentsOf.js";

/** Builds the `ExtHostDebugService$substituteVariables` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$substituteVariables",

		Run: async (Payload: any, State: ReverseState) => {
			const { FolderURI, Configuration } = DebugSubstituteArgumentsOf(
				Payload,

				"ExtHostDebugService$substituteVariables",
			);

			return ProxyOf(State, "ExtHostDebugService").$substituteVariables(
				FolderURI,

				Configuration,
			);
		},

		Shape: "ExtHostDebugService",
	};
};
