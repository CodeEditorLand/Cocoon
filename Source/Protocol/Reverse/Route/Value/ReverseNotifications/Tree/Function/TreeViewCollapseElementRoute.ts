/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseNotifications/Tree/Function/TreeViewCollapseElementRoute.ts: TreeViewCollapseElementRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseNotifications/Tree/Function/TreeViewCollapseElementRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TreeViewIDOf from "../../../../../Core/Identity/Function/TreeViewIDOf.js";

/** Builds the `$treeView:collapseElement` reverse notification route. */

export default (): ReverseRoute => {
	return {
		Kind: "Notification",

		Proxy: "$setExpanded",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "$treeView:collapseElement";

			const ViewID = TreeViewIDOf(Payload, Method, "viewId");

			const HandleRaw = Payload?.elementHandle ?? Payload?.handle;

			if (typeof HandleRaw !== "string" || HandleRaw.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingTreeItemHandle:${Method}`,
				);
			}

			await ProxyOf(State, "ExtHostTreeViews").$setExpanded(
				ViewID,

				HandleRaw,

				false,
			);

			return undefined;
		},

		Shape: "ExtHostTreeViews",
	};
};
