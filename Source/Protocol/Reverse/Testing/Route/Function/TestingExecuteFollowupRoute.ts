/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingExecuteFollowupRoute.ts: TestingExecuteFollowupRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingExecuteFollowupRoute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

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
			const ID = TestingArgumentOf(Payload, 0, "id");

			if (typeof ID !== "number" || !Number.isFinite(ID)) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingTestFollowupId:ExtHostTesting$executeTestFollowup",
				);
			}

			return ProxyOf(State, "ExtHostTesting").$executeTestFollowup(ID);
		},

		Shape: "ExtHostTesting",
	};
};
