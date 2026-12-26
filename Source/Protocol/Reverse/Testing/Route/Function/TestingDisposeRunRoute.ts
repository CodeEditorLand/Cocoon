/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingDisposeRunRoute.ts: TestingDisposeRunRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingDisposeRunRoute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import TestingArgumentOf from "../../Function/TestingArgumentOf.js";

/** Builds the `$disposeRun` notification route. */

export default (): ReverseRoute => {

	return {
		Kind: "Notification",

		Proxy: "$disposeRun",

		Run: async (Payload: any, State: ReverseState) => {
			const RunID = TestingArgumentOf(Payload, 0, "runId");

			if (typeof RunID !== "string" || RunID.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingRunId:ExtHostTesting$disposeRun",
				);
			}

			await ProxyOf(State, "ExtHostTesting").$disposeRun(RunID);

			return undefined;
		},

		Shape: "ExtHostTesting",
	};
};
