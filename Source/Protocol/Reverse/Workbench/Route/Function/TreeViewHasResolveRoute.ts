/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/Function/TreeViewHasResolveRoute.ts: TreeViewHasResolveRoute.
 *
 * @module Protocol/Reverse/Workbench/Route/Function/TreeViewHasResolveRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackViewIdOf from "../../Helper/Function/CallbackViewIdOf.js";

/** Tree-view has-resolve route (request). */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$hasResolve",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewId = CallbackViewIdOf(Payload, "$hasResolve");

			const TreeViews = ProxyOf(State, "ExtHostTreeViews");

			return TreeViews.$hasResolve(ViewId);
		},

		Shape: "ExtHostTreeViews",
	};
};
