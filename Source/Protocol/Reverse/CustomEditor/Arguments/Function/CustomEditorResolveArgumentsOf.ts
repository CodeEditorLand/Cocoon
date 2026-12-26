/**
 * # Cocoon/Source/Protocol/Reverse/CustomEditor/Arguments/Function/CustomEditorResolveArgumentsOf.ts: CustomEditorResolveArgumentsOf.
 *
 * @module Protocol/Reverse/CustomEditor/Arguments/Function/CustomEditorResolveArgumentsOf
 */

import CustomEditorHandleOf from "../../Function/CustomEditorHandleOf.js";

import CustomEditorPanelInitDataOf from "../../Function/CustomEditorPanelInitDataOf.js";

import CustomEditorPositionOf from "../../Function/CustomEditorPositionOf.js";

import CustomEditorResourceOf from "../../Function/CustomEditorResourceOf.js";

import CustomEditorViewTypeOf from "../../Function/CustomEditorViewTypeOf.js";

import LooksLikeCustomEditorHandle from "../../Function/LooksLikeCustomEditorHandle.js";

/** Extracts resolve arguments from either the legacy or the vanilla order. */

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

	if (!Array.isArray(Payload) && Array.isArray(Payload?.args)) {
		Payload = Payload.args;
	}

	if (!Array.isArray(Payload)) {
		return {
			Handle: CustomEditorHandleOf(
				Payload?.handle ??
					Payload?.webviewHandle ??
					Payload?.webviewPanelHandle,

				Method,
			),

			InitData: CustomEditorPanelInitDataOf(Payload?.initData),

			Position: CustomEditorPositionOf(Payload?.position),

			Resource: CustomEditorResourceOf(
				Payload?.resource ?? Payload?.uri,

				Method,
			),

			ViewType: CustomEditorViewTypeOf(Payload, Method),
		};
	}

	const Resource = CustomEditorResourceOf(Payload[0], Method);

	const Second = Payload[1];

	const Third = Payload[2];

	// Vanilla: [resource, handle, viewType, initData, position, token].
	// Legacy Mountain: [resource, viewType, handle, initData?, position?].
	const LooksVanilla =
		Payload.length >= 6 ||
		typeof Second === "number" ||
		(Payload.length >= 5 &&
			typeof Payload[4] === "number" &&
			Payload[3] !== null &&
			typeof Payload[3] === "object") ||
		(typeof Second === "string" &&
			typeof Third === "string" &&
			(Payload[3] !== undefined || Payload[4] !== undefined) &&
			LooksLikeCustomEditorHandle(Second));

	if (LooksVanilla) {
		return {
			Handle: CustomEditorHandleOf(Second, Method),

			InitData: CustomEditorPanelInitDataOf(Payload[3]),

			Position: CustomEditorPositionOf(Payload[4]),

			Resource,

			ViewType: CustomEditorViewTypeOf(Third, Method),
		};
	}

	return {
		Handle: CustomEditorHandleOf(Third, Method),

		InitData: CustomEditorPanelInitDataOf(Payload[3]),

		Position: CustomEditorPositionOf(Payload[4]),

		Resource,

		ViewType: CustomEditorViewTypeOf(Second, Method),
	};
};
