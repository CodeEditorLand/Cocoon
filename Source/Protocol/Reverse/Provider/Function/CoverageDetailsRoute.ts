/**
 * # Cocoon/Source/Protocol/Reverse/Provider/Function/CoverageDetailsRoute.ts: CoverageDetailsRoute.
 *
 * @module Protocol/Reverse/Provider/Function/CoverageDetailsRoute
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../Core/Value/CancellationTokenStub.js";

import ProviderArgumentOf from "./ProviderArgumentOf.js";

/** Builds the shared coverage-details pull route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$getCoverageDetails",

		Run: async (Payload: any, State: ReverseState) => {
			const CoverageId =
				ProviderArgumentOf(Payload, 0, "coverageId") ??
				ProviderArgumentOf(Payload, 0, "id");

			if (typeof CoverageId !== "string" || CoverageId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingCoverageId:test.getCoverageDetails",
				);
			}

			const TestId = ProviderArgumentOf(Payload, 1, "testId");

			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$getCoverageDetails(
				CoverageId,

				TestId ?? undefined,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	};
};
