/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthCreateTemplateRoute.ts: CommentsLfAuthCreateTemplateRoute.
 *
 * @module Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthCreateTemplateRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

import CommentsLfAuthHandleOf from "../../Helper/Function/CommentsLfAuthHandleOf.js";

import CommentsLfAuthUriOf from "../../Helper/Function/CommentsLfAuthUriOf.js";

/** Create-comment-thread-template route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$createCommentThreadTemplate",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$createCommentThreadTemplate";

			const Handle = CommentsLfAuthHandleOf(
				CommentsLfAuthFirstOf(Payload, 0, [
					"handle",

					"commentControllerHandle",

					"controllerHandle",
				]),

				Method,
			);

			const Uri = CommentsLfAuthUriOf(
				CommentsLfAuthFirstOf(Payload, 1, ["uri", "resource"]),

				Method,
			);

			const Range = CommentsLfAuthArgumentOf(
				Payload,

				2,

				"range",
			);

			const EditorId = CommentsLfAuthArgumentOf(
				Payload,

				3,

				"editorId",
			);

			const Comments = ProxyOf(State, "ExtHostComments");

			await Comments.$createCommentThreadTemplate(
				Handle,

				Uri,

				Range ?? null,

				EditorId,
			);

			return undefined;
		},

		Shape: "ExtHostComments",
	};
};
