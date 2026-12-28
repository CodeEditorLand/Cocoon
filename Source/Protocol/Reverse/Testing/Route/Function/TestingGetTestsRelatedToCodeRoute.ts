/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Route/Function/TestingGetTestsRelatedToCodeRoute.ts: TestingGetTestsRelatedToCodeRoute.
 *
 * @module Protocol/Reverse/Testing/Route/Function/TestingGetTestsRelatedToCodeRoute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import { NormalizeURI } from "../../../../InitData.js";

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
			const URIRaw = TestingArgumentOf(Payload, 0, "uri");

			if (URIRaw === undefined || URIRaw === null || URIRaw === "") {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingURI:ExtHostTesting$getTestsRelatedToCode",
				);
			}

			const PositionRaw = TestingArgumentOf(Payload, 1, "position") ?? {};

			const Line = Number(
				PositionRaw?.lineNumber ?? PositionRaw?.line ?? 1,
			);

			const Column = Number(
				PositionRaw?.column ?? PositionRaw?.character ?? 1,
			);

			return ProxyOf(State, "ExtHostTesting").$getTestsRelatedToCode(
				NormalizeURI(URIRaw),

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
