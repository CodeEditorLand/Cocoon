/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingPollRoute.ts: TestingPollRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Testing/Function/TestingPollRoute
 */

import { WaitForTestEvents } from "../../../../../../Relay.js";
import TimeoutOf from "../../../../../Configuration/Delta/Function/TimeoutOf.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";

/** Builds the `test.poll` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$pollTests",

		Run: async (Payload: any) => ({
			events: await WaitForTestEvents(TimeoutOf(Payload)),
		}),

		Shape: "ExtHostTesting",
	};
};
