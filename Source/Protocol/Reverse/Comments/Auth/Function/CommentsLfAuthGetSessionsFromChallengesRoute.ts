/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthGetSessionsFromChallengesRoute.ts: CommentsLfAuthGetSessionsFromChallengesRoute.
 *
 * @module Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthGetSessionsFromChallengesRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthOptionsOf from "../../Helper/Function/CommentsLfAuthOptionsOf.js";

import CommentsLfAuthProviderOf from "../../Helper/Function/CommentsLfAuthProviderOf.js";

/** Auth `$getSessionsFromChallenges` route. */

export default (): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy: "$getSessionsFromChallenges",

		Run: async (Payload: any, State: ReverseState) => {
			const ProviderID = CommentsLfAuthProviderOf(
				Payload,

				"$getSessionsFromChallenges",
			);

			const Constraint = CommentsLfAuthArgumentOf(
				Payload,

				1,

				"constraint",
			);

			const Options = CommentsLfAuthOptionsOf(
				CommentsLfAuthArgumentOf(Payload, 2, "options"),
			);

			return ProxyOf(
				State,

				"ExtHostAuthentication",
			).$getSessionsFromChallenges(
				ProviderID,

				Constraint,

				Options,
			);
		},

		Shape: "ExtHostAuthentication",
	};
};
