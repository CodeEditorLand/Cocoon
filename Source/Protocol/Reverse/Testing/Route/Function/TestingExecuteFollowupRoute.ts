/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingExecuteFollowupRoute.ts: TestingExecuteFollowupRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingExecuteFollowupRoute
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import TestingArgumentOf from "../../Function/TestingArgumentOf.js";

/** Builds the `$executeTestFollowup` request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$executeTestFollowup",

		Run: async (Payload: any, State: ReverseState) => {
			const Id = TestingArgumentOf(Payload, 0, "id");

			if (typeof Id !== "number" || !Number.isFinite(Id)) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingTestFollowupId:ExtHostTesting$executeTestFollowup",
				);
			}

			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$executeTestFollowup(Id);
		},

		Shape: "ExtHostTesting",
	};
};
