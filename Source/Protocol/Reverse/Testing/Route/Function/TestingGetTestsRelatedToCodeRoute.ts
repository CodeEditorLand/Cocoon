/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingGetTestsRelatedToCodeRoute.ts: TestingGetTestsRelatedToCodeRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingGetTestsRelatedToCodeRoute
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import { NormalizeUri } from "../../../../InitData.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import TestingArgumentOf from "../../Function/TestingArgumentOf.js";

/** Builds the `$getTestsRelatedToCode` request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$getTestsRelatedToCode",

		Run: async (Payload: any, State: ReverseState) => {
			const UriRaw = TestingArgumentOf(Payload, 0, "uri");

			if (UriRaw === undefined || UriRaw === null || UriRaw === "") {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingUri:ExtHostTesting$getTestsRelatedToCode",
				);
			}

			const PositionRaw = TestingArgumentOf(Payload, 1, "position") ?? {};

			const Line = Number(
				PositionRaw?.lineNumber ?? PositionRaw?.line ?? 1,
			);

			const Column = Number(
				PositionRaw?.column ?? PositionRaw?.character ?? 1,
			);

			const Testing = ProxyOf(State, "ExtHostTesting");

			return Testing.$getTestsRelatedToCode(
				NormalizeUri(UriRaw),

				{
					column: Number.isFinite(Column) && Column > 0 ? Column : 1,

					lineNumber: Number.isFinite(Line) && Line > 0 ? Line : 1,
				},

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTesting",
	};
};
