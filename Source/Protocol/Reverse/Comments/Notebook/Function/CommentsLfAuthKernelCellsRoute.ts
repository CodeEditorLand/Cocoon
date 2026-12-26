/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Notebook/Function/CommentsLfAuthKernelCellsRoute.ts: CommentsLfAuthKernelCellsRoute.
 *
 * @module Protocol/Reverse/Comments/Notebook/Function/CommentsLfAuthKernelCellsRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CommentsLfAuthArgumentOf from "../../Helper/Function/CommentsLfAuthArgumentOf.js";

import CommentsLfAuthFirstOf from "../../Helper/Function/CommentsLfAuthFirstOf.js";

import CommentsLfAuthHandleOf from "../../Helper/Function/CommentsLfAuthHandleOf.js";

import CommentsLfAuthURIOf from "../../Helper/Function/CommentsLfAuthURIOf.js";

/** Notebook kernel cell-execution route (`$executeCells`/`$cancelCells`). */

export default (Method: "$executeCells" | "$cancelCells"): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy: Method,

		Run: async (Payload: any, State: ReverseState) => {
			const RouteMethod = `ExtHostNotebookKernels${Method}`;

			const Handle = CommentsLfAuthHandleOf(
				CommentsLfAuthFirstOf(Payload, 0, ["handle", "kernelHandle"]),

				RouteMethod,
			);

			const Uri = CommentsLfAuthURIOf(
				CommentsLfAuthFirstOf(Payload, 1, ["uri", "notebookUri"]),

				RouteMethod,
			);

			const Handles = CommentsLfAuthArgumentOf(
				Payload,

				2,

				"handles",
			);

			await ProxyOf(State, "ExtHostNotebookKernels")[Method](
				Handle,

				Uri,

				Array.isArray(Handles) ? Handles : [],
			);

			return undefined;
		},

		Shape: "ExtHostNotebookKernels",
	};
};
