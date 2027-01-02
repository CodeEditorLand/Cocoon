/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Activate/Function/DeltaExtensionsRoute.ts: DeltaExtensionsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Activate/Function/DeltaExtensionsRoute
 */

import ExtensionDeltaOf from "../../../../../Configuration/Delta/Function/ExtensionDeltaOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `$deltaExtensions` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$deltaExtensions",

		Run: async (Payload: any, State: ReverseState) => {
			await ProxyOf(
				State,

				"ExtHostExtensionService",
			).$deltaExtensions(ExtensionDeltaOf(Payload));

			return undefined;
		},

		Shape: "ExtHostExtensionService",
	};
};
