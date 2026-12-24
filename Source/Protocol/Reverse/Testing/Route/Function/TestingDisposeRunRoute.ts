/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingDisposeRunRoute.ts: TestingDisposeRunRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingDisposeRunRoute
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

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
			const RunId = TestingArgumentOf(Payload, 0, "runId");

			if (typeof RunId !== "string" || RunId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingRunId:ExtHostTesting$disposeRun",
				);
			}

			const Testing = ProxyOf(State, "ExtHostTesting");

			await Testing.$disposeRun(RunId);

			return undefined;
		},

		Shape: "ExtHostTesting",
	};
};
