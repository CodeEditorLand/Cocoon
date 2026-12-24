/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRegisterDynamicRoute.ts: CommentsLfAuthRegisterDynamicRoute.
 *
 * @module Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRegisterDynamicRoute
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import { NormalizeUri } from "../../../../InitData.js";

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

/** Auth `$registerDynamicAuthProvider` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$registerDynamicAuthProvider",

		Run: async (Payload: any, State: ReverseState) => {
			const AuthorizationServer = NormalizeUri(
				CommentsLfAuthFirstOf(Payload, 0, [
					"authorizationServer",

					"authorizationServerComponents",
				]),
			);

			if (
				AuthorizationServer === undefined ||
				AuthorizationServer === null
			) {
				throw new GrpcError(
					GrpcStatus.InvalidArgument,

					"Cocoon:Reverse:MissingUri:$registerDynamicAuthProvider",
				);
			}

			const ServerMetadata = CommentsLfAuthArgumentOf(
				Payload,

				1,

				"serverMetadata",
			);

			const ResourceMetadata = CommentsLfAuthFirstOf(Payload, 2, [
				"resourceMetadata",

				"resource",
			]);

			const ClientId = CommentsLfAuthArgumentOf(
				Payload,

				3,

				"clientId",
			);

			const ClientSecret = CommentsLfAuthArgumentOf(
				Payload,

				4,

				"clientSecret",
			);

			const InitialTokens = CommentsLfAuthArgumentOf(
				Payload,

				5,

				"initialTokens",
			);

			const ProviderId = CommentsLfAuthFirstOf(Payload, 6, [
				"providerId",

				"id",
			]);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$registerDynamicAuthProvider(
				AuthorizationServer,

				ServerMetadata ?? {},

				ResourceMetadata,

				ClientId,

				ClientSecret,

				InitialTokens,

				ProviderId,
			);
		},

		Shape: "ExtHostAuthentication",
	};
};
