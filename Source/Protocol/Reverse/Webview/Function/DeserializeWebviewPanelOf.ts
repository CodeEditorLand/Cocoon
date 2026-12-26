/**
 * # Cocoon/Source/Protocol/Reverse/Webview/Function/DeserializeWebviewPanelOf.ts: DeserializeWebviewPanelOf.
 *
 * @module Protocol/Reverse/Webview/Function/DeserializeWebviewPanelOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import HandleOf from "../../Core/Identity/Function/HandleOf.js";

import NewWebviewHandle from "./NewWebviewHandle.js";

import WebviewInitDataOf from "./WebviewInitDataOf.js";

/** Normalizes a `deserializeWebviewPanel` payload into vanilla arguments. */

const Fn = (
	Payload: any,

	Method: string,
): {

	Handle: string | number;

	InitData: any;

	Position: number;

	ViewType: string;
} => {

	let HandleRaw: any;

	let ViewTypeRaw: any;

	let InitDataRaw: any;

	let PositionRaw: any;

	if (Array.isArray(Payload)) {
		if (Payload.length >= 4) {
			HandleRaw = Payload[0];

			ViewTypeRaw = Payload[1];

			InitDataRaw = Payload[2];

			PositionRaw = Payload[3];
		} else if (Payload.length === 3) {
			if (Payload[1] === null || Payload[1] === undefined) {
				// Legacy `[viewType, null, state]`.
				ViewTypeRaw = Payload[0];

				InitDataRaw = { state: Payload[2] };
			} else if (typeof Payload[1] === "string") {
				// Vanilla `[handle, viewType, initData]`.
				HandleRaw = Payload[0];

				ViewTypeRaw = Payload[1];

				InitDataRaw = Payload[2];
			} else {
				ViewTypeRaw = Payload[0];

				InitDataRaw = { state: Payload[2] };
			}
		} else if (Payload.length === 2) {
			HandleRaw = Payload[0];

			ViewTypeRaw = Payload[1];
		} else if (Payload.length === 1) {
			return Fn(Payload[0], Method);
		}
	} else if (Payload && typeof Payload === "object") {
		HandleRaw = Payload.handle ?? Payload.webviewHandle;

		ViewTypeRaw = Payload.viewType;

		InitDataRaw =
			Payload.initData ??
			(Payload.state !== undefined
				? { state: Payload.state }
				: undefined);

		PositionRaw = Payload.position;
	}

	if (typeof ViewTypeRaw !== "string" || ViewTypeRaw.length === 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingViewType:${Method}`,
		);
	}

	if (
		HandleRaw === undefined ||
		HandleRaw === null ||
		(typeof HandleRaw === "string" && HandleRaw.length === 0)
	) {
		HandleRaw = NewWebviewHandle();
	}

	const Handle = HandleOf({ handle: HandleRaw }, Method);

	const InitData = WebviewInitDataOf(InitDataRaw);

	const Position =
		typeof PositionRaw === "number" &&
		Number.isFinite(PositionRaw) &&
		PositionRaw >= 0
			? PositionRaw
			: 0;

	return {
		Handle,

		InitData,

		Position,

		ViewType: ViewTypeRaw,
	};
};

export default Fn;
