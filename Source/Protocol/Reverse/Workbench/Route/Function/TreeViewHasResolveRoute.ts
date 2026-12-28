/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/Route/Function/TreeViewHasResolveRoute.ts: TreeViewHasResolveRoute.
 *
 * @module Protocol/Reverse/Workbench/Route/Function/TreeViewHasResolveRoute
 */

import type ReverseRoute from "../../../Contract/Interface/ReverseRoute.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import ProxyOf from "../../../Core/Dispatch/Function/ProxyOf.js";

import CallbackViewIDOf from "../../Helper/Function/CallbackViewIDOf.js";

/** Tree-view has-resolve route (request). */

export default (): ReverseRoute => {

	return {
		Kind: "Request",

		Proxy: "$hasResolve",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewID = CallbackViewIDOf(Payload, "$hasResolve");

			return ProxyOf(State, "ExtHostTreeViews").$hasResolve(ViewID);
		},

		Shape: "ExtHostTreeViews",
	};
};
