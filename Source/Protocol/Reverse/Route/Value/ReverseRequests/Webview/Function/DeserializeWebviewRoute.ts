/**
 * # Cocoon/Source/Protocol/Reverse/Route/Value/ReverseRequests/Webview/Function/DeserializeWebviewRoute.ts: DeserializeWebviewRoute.
 *
 * @module Protocol/Reverse/Route/Value/ReverseRequests/Webview/Function/DeserializeWebviewRoute
 */

import { gRPCError, gRPCStatus } from "../../../../../../Server.js";
import type ReverseRoute from "../../../../../Contract/Interface/ReverseRoute.js";
import type ReverseState from "../../../../../Contract/Interface/ReverseState.js";
import ProxyOf from "../../../../../Core/Dispatch/Function/ProxyOf.js";
import HandleOf from "../../../../../Core/Identity/Function/HandleOf.js";
import NoteWebviewResolved from "../../../../../Webview/Function/NoteWebviewResolved.js";
import WebviewInitDataOf from "../../../../../Webview/Function/WebviewInitDataOf.js";

/** Builds the `webview.deserialize` reverse request route. */

export default (): ReverseRoute => {
	return {
		Kind: "Request",

		Proxy: "$deserializeWebviewPanel",

		Run: async (Payload: any, State: ReverseState) => {
			const Method = "webview.deserialize";

			const Handle = HandleOf(Payload, Method);

			const ViewTypeRaw = Payload?.viewType ?? Payload?.viewId;

			if (typeof ViewTypeRaw !== "string" || ViewTypeRaw.length === 0) {
				throw new gRPCError(
					gRPCStatus.InvalidArgument,

					`Cocoon:Reverse:MissingViewType:${Method}`,
				);
			}

			const InitData = WebviewInitDataOf(
				Payload?.initData ?? Payload?.data,
			);

			const Position =
				typeof Payload?.position === "number" &&
				Number.isFinite(Payload.position) &&
				Payload.position >= 0
					? Payload.position
					: 0;

			await ProxyOf(
				State,

				"ExtHostWebviewPanels",
			).$deserializeWebviewPanel(
				Handle,

				ViewTypeRaw,

				InitData,

				Position,
			);

			NoteWebviewResolved(State, {
				Handle,

				Kind: "panel",

				Position,

				Title: InitData?.title ?? "",

				ViewType: ViewTypeRaw,
			});

			return undefined;
		},

		Shape: "ExtHostWebviewPanels",
	};
};
