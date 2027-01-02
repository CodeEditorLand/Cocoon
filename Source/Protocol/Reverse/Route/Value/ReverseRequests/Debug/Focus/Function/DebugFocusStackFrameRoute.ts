/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Debug/Focus/Function/DebugFocusStackFrameRoute.ts: DebugFocusStackFrameRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Debug/Focus/Function/DebugFocusStackFrameRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../../Core/Dispatch/Function/ProxyOf.js";
import FocusDTOOf from "../../../../../../Core/Identity/Function/FocusDTOOf.js";

/** Builds the `debug.focusStackFrame` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$acceptStackFrameFocus",

		Run: async (Payload: any, State: ReverseState) => {
			const Focus = FocusDTOOf(Payload, "debug.focusStackFrame");

			await ProxyOf(State, "ExtHostDebugService").$acceptStackFrameFocus(
				Focus,
			);

			return undefined;
		},

		Shape: "ExtHostDebugService",
	};
};
