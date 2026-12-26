/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthProvideCommentingRangesRoute.ts: CommentsLfAuthProvideCommentingRangesRoute.
 *
 * @module Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthProvideCommentingRangesRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

import CommentsLfAuthHandleOf from "../../Helper/Function/CommentsLfAuthHandleOf.js";

import CommentsLfAuthURIOf from "../../Helper/Function/CommentsLfAuthURIOf.js";

/** Comments callback routes. */

export default (): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy: "$provideCommentingRanges",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$provideCommentingRanges";

			const Handle = CommentsLfAuthHandleOf(
				CommentsLfAuthFirstOf(Payload, 0, [
					"handle",

					"commentControllerHandle",

					"controllerHandle",
				]),

				Method,
			);

			const Uri = CommentsLfAuthURIOf(
				CommentsLfAuthFirstOf(Payload, 1, ["uri", "resource"]),

				Method,
			);

			return ProxyOf(State, "ExtHostComments").$provideCommentingRanges(
				Handle,

				Uri,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostComments",
	};
};
