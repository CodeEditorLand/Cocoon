/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthUpdateTemplateRoute.ts: CommentsLfAuthUpdateTemplateRoute.
 *
 * @module Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthUpdateTemplateRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

import CommentsLfAuthHandleOf from "../../Helper/Function/CommentsLfAuthHandleOf.js";

/** Update-comment-thread-template route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$updateCommentThreadTemplate",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$updateCommentThreadTemplate";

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

			const Range = CommentsLfAuthArgumentOf(
				Payload,

				2,

				"range",
			);

			const Comments = ProxyOf(State, "ExtHostComments");

			await Comments.$updateCommentThreadTemplate(
				Handle,

				ThreadHandle,

				Range ?? null,
			);

			return undefined;
		},

		Shape: "ExtHostComments",
	};
};
