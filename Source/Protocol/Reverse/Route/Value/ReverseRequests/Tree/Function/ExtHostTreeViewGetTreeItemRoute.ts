/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/ExtHostTreeViewGetTreeItemRoute.ts: ExtHostTreeViewGetTreeItemRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/ExtHostTreeViewGetTreeItemRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";
import TreeItemHandleOf from "../../../../../Tree/Function/TreeItemHandleOf.js";
import TreeItemOf from "../../../../../Tree/Function/TreeItemOf.js";

/** Builds the `ExtHostTreeView$getTreeItem` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$resolve",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "ExtHostTreeView$getTreeItem";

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

					`Cocoon:Reverse:MissingViewID:${Method}`,
				);
			}

			const Handle = TreeItemHandleOf(Payload);

			if (!Handle) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingTreeItemHandle:${Method}`,
				);
			}

			return TreeItemOf(
				await ProxyOf(State, "ExtHostTreeViews").$resolve(
					String(ViewIDRaw),

					Handle,

					CancellationTokenStub,
				),
			);
		},

		Shape: "ExtHostTreeViews",
	};
};
