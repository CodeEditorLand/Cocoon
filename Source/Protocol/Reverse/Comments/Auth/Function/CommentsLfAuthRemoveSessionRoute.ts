/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRemoveSessionRoute.ts: CommentsLfAuthRemoveSessionRoute.
 *
 * @module Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRemoveSessionRoute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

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

			const ProviderID = CommentsLfAuthProviderOf(Payload, Method);

			const SessionID = CommentsLfAuthFirstOf(Payload, 1, [
				"sessionId",

				"id",
			]);

			if (typeof SessionID !== "string" || SessionID.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingSessionId:${Method}`,
				);
			}

			await ProxyOf(State, "ExtHostAuthentication").$removeSession(
				ProviderID,

				SessionID,
			);

			return undefined;
		},

		Shape: "ExtHostAuthentication",
	};
};
