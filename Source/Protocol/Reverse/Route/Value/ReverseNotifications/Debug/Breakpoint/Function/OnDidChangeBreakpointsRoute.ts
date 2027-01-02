/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Breakpoint/Function/OnDidChangeBreakpointsRoute.ts: OnDidChangeBreakpointsRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Debug/Breakpoint/Function/OnDidChangeBreakpointsRoute
 */

import type ReverseRoute from "../../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../../Contract/Interface/ReverseState.js";
import ApplyBreakpointDelta from "../../../../../../Debug/Breakpoint/Function/ApplyBreakpointDelta.js";

/** Builds the `$onDidChangeBreakpoints` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$acceptBreakpointsDelta",

		Run: (Payload: any, State: ReverseState) =>
			ApplyBreakpointDelta(
				Payload,

				State,

				"$onDidChangeBreakpoints",
			),

		Shape: "ExtHostDebugService",
	};
};
