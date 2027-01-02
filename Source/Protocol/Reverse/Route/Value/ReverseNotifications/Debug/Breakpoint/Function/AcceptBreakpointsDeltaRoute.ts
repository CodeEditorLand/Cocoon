/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Breakpoint/Function/AcceptBreakpointsDeltaRoute.ts: AcceptBreakpointsDeltaRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Breakpoint/Function/AcceptBreakpointsDeltaRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ApplyBreakpointDelta from "../../../../../../Debug/Breakpoint/Function/ApplyBreakpointDelta.js";

/** Builds the `ExtHostDebugService$acceptBreakpointsDelta` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptBreakpointsDelta",

		Run: (Payload: any, State: ReverseState) =>
			ApplyBreakpointDelta(
				Payload,

				State,

				"ExtHostDebugService$acceptBreakpointsDelta",
			),

		Shape: "ExtHostDebugService",
	};
};
