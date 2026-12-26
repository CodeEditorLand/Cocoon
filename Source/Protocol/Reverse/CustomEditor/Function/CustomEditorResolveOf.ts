/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorResolveOf.ts: CustomEditorResolveOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorResolveOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import { NormalizeURI } from "../../../InitData.js";

import CustomEditorInitDataOf from "./CustomEditorInitDataOf.js";

/** Extracts the custom-editor resolve arguments from Mountain's payload. */

export default (
	Payload: any,

	Method: string,
): {

	Resource: any;

	ViewType: string;

	Handle: string | number;

	InitData: any;

	Position: number;
} => {

	let ResourceRaw: any;

	let ViewTypeRaw: any;

	let HandleRaw: any;

	let InitDataRaw: any;

	let PositionRaw: any;

	if (Array.isArray(Payload)) {
		ResourceRaw = Payload[0];

		ViewTypeRaw = Payload[1];

		HandleRaw = Payload[2];

		InitDataRaw = Payload[3];

		PositionRaw = Payload[4];
	} else {
		ResourceRaw = Payload?.resource ?? Payload?.uri;

		ViewTypeRaw = Payload?.viewType;

		HandleRaw =
			Payload?.handle ??
			Payload?.webviewHandle ??
			Payload?.webviewPanelHandle;

		InitDataRaw = Payload?.initData;

		PositionRaw = Payload?.position;
	}

	const Resource = NormalizeURI(ResourceRaw);

	const ViewType = typeof ViewTypeRaw === "string" ? ViewTypeRaw : "";

	if (
		!Resource ||
		typeof Resource !== "object" ||
		typeof Resource.scheme !== "string"
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingResource:${Method}`,
		);
	}

	if (!ViewType) {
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
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	const Handle: string | number =
		typeof HandleRaw === "number" || typeof HandleRaw === "string"
			? HandleRaw
			: String(HandleRaw);

	const Position =
		typeof PositionRaw === "number" &&
		Number.isFinite(PositionRaw) &&
		PositionRaw >= 0
			? PositionRaw
			: 0;

	return {
		Handle,

		InitData: CustomEditorInitDataOf(InitDataRaw),

		Position,

		Resource,

		ViewType,
	};
};
