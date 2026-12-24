/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRemoveSessionRoute.ts: CommentsLfAuthRemoveSessionRoute.
 *
 * @module Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRemoveSessionRoute
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

import CommentsLfAuthProviderOf from "../../Helper/Function/CommentsLfAuthProviderOf.js";

/** Auth `$removeSession` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$removeSession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$removeSession";

			const ProviderId = CommentsLfAuthProviderOf(Payload, Method);

			const SessionId = CommentsLfAuthFirstOf(Payload, 1, [
				"sessionId",

				"id",
			]);

			if (typeof SessionId !== "string" || SessionId.length === 0) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					`Cocoon:Reverse:MissingSessionId:${Method}`,
				);
			}

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			await Authentication.$removeSession(ProviderId, SessionId);

			return undefined;
		},

		Shape: "ExtHostAuthentication",
	};
};
