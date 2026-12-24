/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthCreateSessionRoute.ts: CommentsLfAuthCreateSessionRoute.
 *
 * @module Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthCreateSessionRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthOptionsOf from "../../Helper/Function/CommentsLfAuthOptionsOf.js";

import CommentsLfAuthProviderOf from "../../Helper/Function/CommentsLfAuthProviderOf.js";

import CommentsLfAuthScopesOf from "../../Helper/Function/CommentsLfAuthScopesOf.js";

/** Auth `$createSession` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$createSession",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$createSession";

			const ProviderId = CommentsLfAuthProviderOf(Payload, Method);

			const Scopes = CommentsLfAuthScopesOf(
				CommentsLfAuthArgumentOf(Payload, 1, "scopes"),
			);

			const Options = CommentsLfAuthOptionsOf(
				CommentsLfAuthArgumentOf(Payload, 2, "options"),
			);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$createSession(ProviderId, Scopes, Options);
		},

		Shape: "ExtHostAuthentication",
	};
};
