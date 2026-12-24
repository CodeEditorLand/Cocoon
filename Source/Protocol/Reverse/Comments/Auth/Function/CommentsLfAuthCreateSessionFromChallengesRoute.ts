/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthCreateSessionFromChallengesRoute.ts: CommentsLfAuthCreateSessionFromChallengesRoute.
 *
 * @module Protocol/Reverse/Comments/Auth/Function/CommentsLfAuthCreateSessionFromChallengesRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthOptionsOf from "../../Helper/Function/CommentsLfAuthOptionsOf.js";

import CommentsLfAuthProviderOf from "../../Helper/Function/CommentsLfAuthProviderOf.js";

/** Auth `$createSessionFromChallenges` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$createSessionFromChallenges",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$createSessionFromChallenges";

			const ProviderId = CommentsLfAuthProviderOf(Payload, Method);

			const Constraint = CommentsLfAuthArgumentOf(
				Payload,

				1,

				"constraint",
			);

			const Options = CommentsLfAuthOptionsOf(
				CommentsLfAuthArgumentOf(Payload, 2, "options"),
			);

			const Authentication = ProxyOf(State, "ExtHostAuthentication");

			return Authentication.$createSessionFromChallenges(
				ProviderId,

				Constraint,

				Options,
			);
		},

		Shape: "ExtHostAuthentication",
	};
};
