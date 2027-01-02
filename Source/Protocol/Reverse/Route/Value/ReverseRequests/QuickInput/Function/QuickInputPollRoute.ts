/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/QuickInput/Function/QuickInputPollRoute.ts: QuickInputPollRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/QuickInput/Function/QuickInputPollRoute
 */

import { WaitForQuickInputEvents } from "../../../../../../Relay.js";
import TimeoutOf from "../../../../../Configuration/Delta/Function/TimeoutOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";

/** Builds the `quickInput.poll` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$pollQuickInput",

		Run: async (Payload: any) => ({
			events: await WaitForQuickInputEvents(TimeoutOf(Payload)),
		}),

		Shape: "ExtHostQuickOpen",
	};
};
