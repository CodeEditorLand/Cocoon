/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Notebook/Function/CommentsLfAuthSearchInNotebooksRoute.ts: CommentsLfAuthSearchInNotebooksRoute.
 *
 * @module Protocol/Reverse/Comments/Notebook/Function/CommentsLfAuthSearchInNotebooksRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CancellationTokenStub from "../../../Core/Value/CancellationTokenStub.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

import CommentsLfAuthHandleOf from "../../Helper/Function/CommentsLfAuthHandleOf.js";

/** Notebook `$searchInNotebooks` route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$searchInNotebooks",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostNotebook$searchInNotebooks";

			const Handle = CommentsLfAuthHandleOf(
				CommentsLfAuthFirstOf(Payload, 0, ["handle", "providerHandle"]),

				Method,
			);

			const TextQuery = CommentsLfAuthArgumentOf(
				Payload,

				1,

				"textQuery",
			);

			const ViewTypeFileTargets = CommentsLfAuthArgumentOf(
				Payload,

				2,

				"viewTypeFileTargets",
			);

			const OtherViewTypeFileTargets = CommentsLfAuthArgumentOf(
				Payload,

				3,

				"otherViewTypeFileTargets",
			);

			const Notebook = ProxyOf(State, "ExtHostNotebook");

			return Notebook.$searchInNotebooks(
				Handle,

				TextQuery,

				Array.isArray(ViewTypeFileTargets) ? ViewTypeFileTargets : [],

				Array.isArray(OtherViewTypeFileTargets)
					? OtherViewTypeFileTargets
					: [],

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostNotebook",
	};
};
