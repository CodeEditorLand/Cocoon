/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/TreeHandleDropRoute.ts: TreeHandleDropRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Tree/Function/TreeHandleDropRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import StringListOf from "../../../../../Core/Identity/Function/StringListOf.js";
import TreeViewIDOf from "../../../../../Core/Identity/Function/TreeViewIDOf.js";
import CancellationTokenStub from "../../../../../Core/Value/CancellationTokenStub.js";

/** Builds the `tree.handleDrop` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$handleDrop",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "tree.handleDrop";

			const DestinationViewID = TreeViewIDOf(
				Payload,

				Method,

				"destinationViewId",
			);

			const RequestID = Number(
				Payload?.requestId ?? Payload?.requestID ?? 0,
			);

			if (!Number.isFinite(RequestID)) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:InvalidRequestID:${Method}`,
				);
			}

			const TransferRaw =
				Payload?.treeDataTransfer ??
				Payload?.treeDataTransferDTO ??
				Payload?.dataTransfer;

			const TreeDataTransfer =
				TransferRaw &&
				typeof TransferRaw === "object" &&
				!Array.isArray(TransferRaw)
					? TransferRaw
					: { items: [] };

			const TargetHandle =
				Payload?.targetHandle ?? Payload?.targetItemHandle ?? undefined;

			const OperationUUID =
				typeof Payload?.operationUUID === "string" &&
				Payload.operationUUID.length > 0
					? Payload.operationUUID
					: undefined;

			const SourceViewIDRaw = Payload?.sourceViewId;

			const SourceViewID =
				(typeof SourceViewIDRaw === "string" ||
					typeof SourceViewIDRaw === "number") &&
				String(SourceViewIDRaw).length > 0
					? String(SourceViewIDRaw)
					: undefined;

			const SourceTreeItemHandles = StringListOf(
				Payload?.sourceTreeItemHandles,
			);

			return ProxyOf(State, "ExtHostTreeViews").$handleDrop(
				DestinationViewID,

				RequestID,

				TreeDataTransfer,

				TargetHandle,

				CancellationTokenStub,

				OperationUUID,

				SourceViewID,

				SourceTreeItemHandles,
			);
		},

		Shape: "ExtHostTreeViews",
	};
};
