/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/ExtHostTreeViewGetChildrenRoute.ts: ExtHostTreeViewGetChildrenRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/ExtHostTreeViewGetChildrenRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import TreeChildrenOf from "../../../../../Tree/Function/TreeChildrenOf.js";
import TreeItemHandleOf from "../../../../../Tree/Function/TreeItemHandleOf.js";

/** Builds the `ExtHostTreeView$getChildren` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$getChildren",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewIDRaw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.viewId ??
					Payload?.view_identifier ??
					Payload?.viewID);

			if (
				(typeof ViewIDRaw !== "string" &&
					typeof ViewIDRaw !== "number") ||
				String(ViewIDRaw).length === 0
			) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingViewID:${"ExtHostTreeView$getChildren"}`,
				);
			}

			const ItemHandle = TreeItemHandleOf(Payload);

			return TreeChildrenOf(
				await ProxyOf(State, "ExtHostTreeViews").$getChildren(
					String(ViewIDRaw),

					ItemHandle ? [ItemHandle] : undefined,
				),
			);
		},

		Shape: "ExtHostTreeViews",
	};
};
