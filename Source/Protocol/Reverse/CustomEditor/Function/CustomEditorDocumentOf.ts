/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Function/CustomEditorDocumentOf.ts: CustomEditorDocumentOf.
 *
 * @module Protocol/Reverse/CustomEditor/Function/CustomEditorDocumentOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import { NormalizeURI } from "../../../InitData.js";

/** Extracts a custom-document resource and view type for `$onSave`. */

export default (
	Payload: any,

	Method: string,
): { Resource: any; ViewType: string } => {

	const Identifier = Array.isArray(Payload)

		? Payload[0]
		: (Payload?.document ?? Payload?.identifier ?? Payload);

	let ResourceRaw =
		Identifier?.resource ??
		Identifier?.uri ??
		Payload?.resource ??
		Payload?.uri;

	let ViewTypeRaw = Identifier?.viewType ?? Payload?.viewType;

	if (
		Array.isArray(Payload) &&
		ResourceRaw === undefined &&
		Payload[0] &&
		(typeof Payload[0] === "object" || typeof Payload[0] === "string")
	) {
		// Also accept the vanilla `[resourceComponents, viewType]` order.
		ResourceRaw = Payload[0];

		ViewTypeRaw = ViewTypeRaw ?? Payload[1];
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

	return { Resource, ViewType };
};
