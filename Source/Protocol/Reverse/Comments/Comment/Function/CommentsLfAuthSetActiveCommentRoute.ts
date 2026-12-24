/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthSetActiveCommentRoute.ts: CommentsLfAuthSetActiveCommentRoute.
 *
 * @module Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthSetActiveCommentRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

import CommentsLfAuthHandleOf from "../../Helper/Function/CommentsLfAuthHandleOf.js";

/** Set-active-comment route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$setActiveComment",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$setActiveComment";

			const Handle = CommentsLfAuthHandleOf(
				CommentsLfAuthFirstOf(Payload, 0, [
					"handle",

					"commentControllerHandle",

					"controllerHandle",
				]),

				Method,
			);

			const CommentInfo = CommentsLfAuthFirstOf(Payload, 1, [
				"commentInfo",

				"comment",
			]);

			const Comments = ProxyOf(State, "ExtHostComments");

			await Comments.$setActiveComment(
				Handle,

				CommentInfo === null ? undefined : CommentInfo,
			);

			return undefined;
		},

		Shape: "ExtHostComments",
	};
};
