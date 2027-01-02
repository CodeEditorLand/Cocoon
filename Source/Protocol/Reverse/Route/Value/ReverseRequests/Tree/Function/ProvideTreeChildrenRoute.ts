/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/ProvideTreeChildrenRoute.ts: ProvideTreeChildrenRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/ProvideTreeChildrenRoute
 */

import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TreeViewIDOf from "../../../../../Core/Identity/Function/TreeViewIDOf.js";
import TreeChildrenOf from "../../../../../Tree/Function/TreeChildrenOf.js";
import TreeItemHandleOf from "../../../../../Tree/Function/TreeItemHandleOf.js";

/** Builds the `$provideTreeChildren` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$getChildren",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewID = TreeViewIDOf(
				Payload,

				"$provideTreeChildren",

				"viewId",
			);

			const ItemHandle = TreeItemHandleOf(Payload);

			return {
				items: TreeChildrenOf(
					await ProxyOf(State, "ExtHostTreeViews").$getChildren(
						ViewID,

						ItemHandle ? [ItemHandle] : undefined,
					),
				),
			};
		},

		Shape: "ExtHostTreeViews",
	};
};
