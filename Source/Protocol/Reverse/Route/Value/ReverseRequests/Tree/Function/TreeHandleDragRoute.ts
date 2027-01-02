/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/TreeHandleDragRoute.ts: TreeHandleDragRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/TreeHandleDragRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import OperationUUIDOf from "../../../../../Core/Identity/Function/OperationUUIDOf.js";
import StringListOf from "../../../../../Core/Identity/Function/StringListOf.js";
import TreeViewIDOf from "../../../../../Core/Identity/Function/TreeViewIDOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `tree.handleDrag` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$handleDrag",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "tree.handleDrag";

			const SourceViewID = TreeViewIDOf(Payload, Method, "sourceViewId");

			const Handles = StringListOf(Payload?.sourceTreeItemHandles) ?? [];

			const OperationUUID = OperationUUIDOf(Payload, Method);

			return ProxyOf(State, "ExtHostTreeViews").$handleDrag(
				SourceViewID,

				Handles,

				OperationUUID,

				CancellationTokenStub,
			);
		},

		Shape: "ExtHostTreeViews",
	};
};
