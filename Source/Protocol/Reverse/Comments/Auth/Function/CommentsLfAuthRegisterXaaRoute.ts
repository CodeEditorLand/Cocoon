/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRegisterXaaRoute.ts: CommentsLfAuthRegisterXaaRoute.
 *
 * @module Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthRegisterXaaRoute
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import { NormalizeURI } from "../../../../InitData.js";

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
			const Issuer = NormalizeURI(
				CommentsLfAuthFirstOf(Payload, 0, [
					"issuer",

					"issuerComponents",
				]),
			);

			if (Issuer === undefined || Issuer === null) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					"Cocoon:Reverse:MissingUri:$registerXaaAuthProvider",
				);
			}

			const ServerMetadata = CommentsLfAuthArgumentOf(
				Payload,

				1,

				"serverMetadata",
			);

			const ClientID = CommentsLfAuthArgumentOf(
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

			return ProxyOf(
				State,

				"ExtHostAuthentication",
			).$registerXaaAuthProvider(
				Issuer,

				ServerMetadata ?? {},

				ClientID,

				ClientSecret,

				InitialTokens,
			);
		},

		Shape: "ExtHostAuthentication",
	};
};
