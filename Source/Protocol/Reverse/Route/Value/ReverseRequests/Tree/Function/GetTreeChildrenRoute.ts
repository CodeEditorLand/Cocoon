/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/GetTreeChildrenRoute.ts: GetTreeChildrenRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/GetTreeChildrenRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import StringListOf from "../../../../../Core/Identity/Function/StringListOf.js";
import TreeChildrenOf from "../../../../../Tree/Function/TreeChildrenOf.js";

/** Builds the `$getChildren` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$getChildren",

		Run: async (Payload: any, State: ReverseState) => {
			const ViewIDRaw = Array.isArray(Payload)
				? Payload[0]
				: (Payload?.viewId ??
					Payload?.viewID ??
					Payload?.view_identifier);

			if (
				(typeof ViewIDRaw !== "string" &&
					typeof ViewIDRaw !== "number") ||
				String(ViewIDRaw).length === 0
			) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingViewID:${"$getChildren"}`,
				);
			}

			const RawHandles = Array.isArray(Payload)
				? Payload[1]
				: (Payload?.treeItemHandles ??
					Payload?.handles ??
					Payload?.treeItemHandle ??
					Payload?.elementHandle);

			let Handles: string[] = [];

			if (Array.isArray(RawHandles)) {
				Handles = StringListOf(RawHandles) ?? [];
			} else if (
				(typeof RawHandles === "string" ||
					typeof RawHandles === "number") &&
				String(RawHandles).length > 0
			) {
				Handles = [String(RawHandles)];
			}

			return {
				items: TreeChildrenOf(
					await ProxyOf(State, "ExtHostTreeViews").$getChildren(
						String(ViewIDRaw),

						Handles.length > 0 ? Handles : undefined,
					),
				),
			};
		},

		Shape: "ExtHostTreeViews",
	};
};
