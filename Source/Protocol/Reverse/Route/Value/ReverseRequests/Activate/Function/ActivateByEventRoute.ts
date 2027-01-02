/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Activate/Function/ActivateByEventRoute.ts: ActivateByEventRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Activate/Function/ActivateByEventRoute
 */

import ActivationEventOf from "../../../../../Configuration/Delta/Function/ActivationEventOf.js";
import ActivationKindOf from "../../../../../Configuration/Delta/Function/ActivationKindOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";

/** Builds the `$activateByEvent` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$activateByEvent",

		Run: async (Payload: any, State: ReverseState) => {
			const Event = ActivationEventOf(Payload);

			await ProxyOf(
				State,

				"ExtHostExtensionService",
			).$activateByEvent(
				Event,

				ActivationKindOf(Payload),
			);

			return undefined;
		},

		Shape: "ExtHostExtensionService",
	};
};
