/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/Function/ProfileReadRoute.ts: ProfileReadRoute.
 *
 * @module Protocol/Reverse/Workbench/Route/Function/ProfileReadRoute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import CallbackFirstOf from "../../Helper/Function/CallbackFirstOf.js";

import CallbackURIOf from "../../Helper/Function/CallbackURIOf.js";

/** Profile read route (request). */

export default (): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy: "$readProfile",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$readProfile";

			const ID = CallbackFirstOf(Payload, 0, ["id", "handlerId"]);

			if (typeof ID !== "string" || ID.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingHandlerId:${Method}`,
				);
			}

			const TargetRaw = CallbackFirstOf(Payload, 1, [
				"idOrUri",

				"uri",

				"target",
			]);

			const Target =
				typeof TargetRaw === "string"
					? TargetRaw
					: CallbackURIOf(TargetRaw, Method);

			return ProxyOf(
				State,

				"ExtHostProfileContentHandlers",
			).$readProfile(ID, Target, CancellationTokenStub);
		},

		Shape: "ExtHostProfileContentHandlers",
	};
};
