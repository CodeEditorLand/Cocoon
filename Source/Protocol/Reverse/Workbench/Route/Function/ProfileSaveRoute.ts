/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/Function/ProfileSaveRoute.ts: ProfileSaveRoute.
 *
 * @module Protocol/Reverse/Workbench/Route/Function/ProfileSaveRoute
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import CallbackFirstOf from "../../Helper/Function/CallbackFirstOf.js";

/** Profile save route (request). */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$saveProfile",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$saveProfile";

			const ID = CallbackFirstOf(Payload, 0, ["id", "handlerId"]);

			if (typeof ID !== "string" || ID.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingHandlerId:${Method}`,
				);
			}

			const Name = CallbackFirstOf(Payload, 1, ["name"]);

			const Content = CallbackFirstOf(Payload, 2, ["content"]);

			if (typeof Name !== "string" || typeof Content !== "string") {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingProfileContent:${Method}`,
				);
			}

			const Handlers = ProxyOf(
				State,

				"ExtHostProfileContentHandlers",
			);

			return Handlers.$saveProfile(
				ID,

				Name,

				Content,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostProfileContentHandlers",
	};
};
