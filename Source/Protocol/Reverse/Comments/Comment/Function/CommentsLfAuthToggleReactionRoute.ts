/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthToggleReactionRoute.ts: CommentsLfAuthToggleReactionRoute.
 *
 * @module Protocol/Reverse/Comments/Comment/Function/CommentsLfAuthToggleReactionRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

import CommentsLfAuthHandleOf from "../../Helper/Function/CommentsLfAuthHandleOf.js";

import CommentsLfAuthURIOf from "../../Helper/Function/CommentsLfAuthURIOf.js";

/** Toggle-reaction route. */

export default (): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy: "$toggleReaction",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$toggleReaction";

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

			const Uri = CommentsLfAuthURIOf(
				CommentsLfAuthFirstOf(Payload, 2, ["uri", "resource"]),

				Method,
			);

			const Comment = CommentsLfAuthArgumentOf(
				Payload,

				3,

				"comment",
			);

			const Reaction = CommentsLfAuthArgumentOf(
				Payload,

				4,

				"reaction",
			);

			return ProxyOf(State, "ExtHostComments").$toggleReaction(
				Handle,

				ThreadHandle,

				Uri,

				Comment,

				Reaction,
			);
		},

		Shape: "ExtHostComments",
	};
};
