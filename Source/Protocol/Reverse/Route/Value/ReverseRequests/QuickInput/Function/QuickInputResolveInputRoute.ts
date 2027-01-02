/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/QuickInput/Function/QuickInputResolveInputRoute.ts: QuickInputResolveInputRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/QuickInput/Function/QuickInputResolveInputRoute
 */

import { ResolveQuickInputInput } from "../../../../../../Relay.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import SessionIDOf from "../../../../../Core/Identity/Function/SessionIDOf.js";

/** Builds the `quickInput.resolveInput` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$resolveInput",

		Run: async (Payload: any, State: ReverseState) => {
			const RequestID = SessionIDOf(Payload, "quickInput.resolveInput");

			const Raw = Object.prototype.hasOwnProperty.call(
				Payload ?? {},

				"value",
			)
				? Payload.value
				: Payload?.result;

			const Resolved = ResolveQuickInputInput(
				RequestID,

				Raw === null ? undefined : Raw,
			);

			if (Resolved) State.QuickInput.ResolvedInputs += 1;

			return { resolved: Resolved };
		},

		Shape: "ExtHostQuickOpen",
	};
};
