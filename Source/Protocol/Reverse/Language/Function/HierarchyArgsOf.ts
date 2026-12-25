/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/HierarchyArgsOf.ts: HierarchyArgsOf.
 *
 * @module Protocol/Reverse/Language/Function/HierarchyArgsOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

import HandleOf from "../../Core/Identity/Function/HandleOf.js";

/** Reads `[handle, sessionId, itemId]` from a hierarchy request. */

export default (
	Args: any[],

	Method: string,
): [any, string, string] => {
	const Handle = HandleOf({ handle: Args[0] }, Method);

	let SessionId = Args[1];

	let ItemId = Args[2];

	if (SessionId && typeof SessionId === "object") {
		const Item = SessionId;

		SessionId =
			Item._sessionId ?? Item.sessionId ?? Item.SessionId ?? undefined;

		ItemId = Item._itemId ?? Item.itemId ?? Item.ItemId ?? undefined;
	}

	if (typeof SessionId !== "string" || typeof ItemId !== "string") {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHierarchyItem:${Method}`,
		);
	}

	return [Handle, SessionId, ItemId];
};
