/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingCancelRunRoute.ts: TestingCancelRunRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingCancelRunRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import TestingArgumentOf from "../../Function/TestingArgumentOf.js";

/** Builds the `$cancelExtensionTestRun` notification route. */

export default (): ReverseRoute => {

	return {
		Kind: "Notification",

		Proxy: "$cancelExtensionTestRun",

		Run: async (Payload: any, State: ReverseState) => {
			const RunRaw = TestingArgumentOf(Payload, 0, "runId");

			const TaskRaw = TestingArgumentOf(Payload, 1, "taskId");

			const RunID =
				RunRaw === null || RunRaw === undefined || RunRaw === ""
					? undefined
					: RunRaw;

			const TaskID =
				TaskRaw === null || TaskRaw === undefined || TaskRaw === ""
					? undefined
					: TaskRaw;

			ProxyOf(State, "ExtHostTesting").$cancelExtensionTestRun(
				RunID,

				TaskID,
			);

			return undefined;
		},

		Shape: "ExtHostTesting",
	};
};
