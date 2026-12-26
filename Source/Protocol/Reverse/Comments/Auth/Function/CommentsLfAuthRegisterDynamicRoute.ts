/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRegisterDynamicRoute.ts: CommentsLfAuthRegisterDynamicRoute.
 *
 * @module Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRegisterDynamicRoute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import { NormalizeURI } from "../../../../InitData.js";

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
			const AuthorizationServer = NormalizeURI(
				CommentsLfAuthFirstOf(Payload, 0, [
					"authorizationServer",

					"authorizationServerComponents",
				]),
			);

			if (
				AuthorizationServer === undefined ||
				AuthorizationServer === null
			) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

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

			const ClientID = CommentsLfAuthArgumentOf(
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

			const ProviderID = CommentsLfAuthFirstOf(Payload, 6, [
				"providerId",

				"id",
			]);

			return ProxyOf(
				State,

				"ExtHostAuthentication",
			).$registerDynamicAuthProvider(
				AuthorizationServer,

				ServerMetadata ?? {},

				ResourceMetadata,

				ClientID,

				ClientSecret,

				InitialTokens,

				ProviderID,
			);
		},

		Shape: "ExtHostAuthentication",
	};
};
