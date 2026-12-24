/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthDeleteThreadRoute.ts: CommentsLfAuthDeleteThreadRoute.
 *
 * @module Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthDeleteThreadRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

import CommentsLfAuthHandleOf from "../../Helper/Function/CommentsLfAuthHandleOf.js";

/** Delete-comment-thread route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$deleteCommentThread",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$deleteCommentThread";

			const Handle = CommentsLfAuthHandleOf(
				CommentsLfAuthFirstOf(Payload, 0, [
					"handle",

					"commentControllerHandle",

					"controllerHandle",
				]),

				Method,
			);

			const ThreadHandle = CommentsLfAuthHandleOf(
				CommentsLfAuthFirstOf(Payload, 1, [
					"threadHandle",

					"commentThreadHandle",
				]),

				Method,
			);

			const Comments = ProxyOf(State, "ExtHostComments");

			Comments.$deleteCommentThread(Handle, ThreadHandle);

			return undefined;
		},

		Shape: "ExtHostComments",
	};
};
