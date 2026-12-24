/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRegisterXaaRoute.ts: CommentsLfAuthRegisterXaaRoute.
 *
 * @module Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRegisterXaaRoute
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import { NormalizeUri } from "../../../../InitData.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

/** Auth `$registerXaaAuthProvider` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$registerXaaAuthProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const Issuer = NormalizeUri(
				CommentsLfAuthFirstOf(Payload, 0, [
					"issuer",

					"issuerComponents",
				]),
			);

			if (Issuer === undefined || Issuer === null) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingUri:$registerXaaAuthProvider",
				);
			}

			const ServerMetadata = CommentsLfAuthArgumentOf(
				Payload,

				1,

				"serverMetadata",
			);

			const ClientId = CommentsLfAuthArgumentOf(
				Payload,

				2,

				"clientId",
			);

			const ClientSecret = CommentsLfAuthArgumentOf(
				Payload,

				3,

				"clientSecret",
			);

			const InitialTokens = CommentsLfAuthArgumentOf(
				Payload,

				4,

				"initialTokens",
			);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$registerXaaAuthProvider(
				Issuer,

				ServerMetadata ?? {},

				ClientId,

				ClientSecret,

				InitialTokens,
			);
		},

		Shape: "ExtHostAuthentication",
	};
};
