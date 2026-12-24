/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Comment/Function/CommentUpdateRoute.ts: CommentUpdateRoute.
 *
 * @module Protocol/Reverse/Comments/Comment/Function/CommentUpdateRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackArgumentOf from "../../../Workbench/Helper/Function/CallbackArgumentOf.js";

import CallbackFirstOf from "../../../Workbench/Helper/Function/CallbackFirstOf.js";

import CallbackHandleOf from "../../../Workbench/Helper/Function/CallbackHandleOf.js";

/** Comment-thread update route (request). */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$updateCommentThread",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$updateCommentThread";

			const ControllerHandle = CallbackHandleOf(
				CallbackFirstOf(Payload, 0, [
					"commentControllerHandle",

					"controllerHandle",

					"handle",
				]),

				Method,
			);

			const ThreadHandle = CallbackHandleOf(
				CallbackFirstOf(Payload, 1, [
					"threadHandle",

					"commentThreadHandle",
				]),

				Method,
			);

			const Changes = CallbackArgumentOf(Payload, 2, "changes") ?? {};

			const Comments = ProxyOf(State, "ExtHostComments");

			await Comments.$updateCommentThread(
				ControllerHandle,

				ThreadHandle,

				Changes,
			);

			return undefined;
		},

		Shape: "ExtHostComments",
	};
};
