/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Focus/Function/AcceptStackFrameFocusRoute.ts: AcceptStackFrameFocusRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Focus/Function/AcceptStackFrameFocusRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FocusDTOOf from "../../../../../../Core/Identity/Function/FocusDTOOf.js";

/** Builds the `ExtHostDebugService$acceptStackFrameFocus` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$acceptStackFrameFocus",

		Run: async (Payload: any, State: ReverseState) => {
			const Focus = FocusDTOOf(
				Payload,

				"ExtHostDebugService$acceptStackFrameFocus",
			);

			await ProxyOf(State, "ExtHostDebugService").$acceptStackFrameFocus(
				Focus,
			);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	};
};
