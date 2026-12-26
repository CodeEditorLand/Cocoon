/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingProvideFollowupsRoute.ts: TestingProvideFollowupsRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingProvideFollowupsRoute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import TestingArgumentOf from "../../Function/TestingArgumentOf.js";

/** Builds the `$provideTestFollowups` pull route. */

export default (): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy: "$provideTestFollowups",

		Run: async (Payload: any, State: ReverseState) => {
			const Req =
				TestingArgumentOf(Payload, 0, "req") ??
				TestingArgumentOf(Payload, 0, "request") ??
				(Array.isArray(Payload) ? undefined : Payload);

			if (!Req || typeof Req !== "object") {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingTestFollowupRequest:ExtHostTesting$provideTestFollowups",
				);
			}

			return ProxyOf(State, "ExtHostTesting").$provideTestFollowups(
				Req,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	};
};
