/**
 * # Cocoon/Source/Protocol/Reverse/Language/Function/HierarchyArgsOf.ts: HierarchyArgsOf.
 *
 * @module Protocol/Reverse/Language/Function/HierarchyArgsOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

import HandleOf from "../../Core/Identity/Function/HandleOf.js";

/** Reads `[handle, sessionId, itemId]` from a hierarchy request. */

export default (
	Args: any[],

	Method: string,
): [any, string, string] => {

	const Handle = HandleOf({ handle: Args[0] }, Method);

	let SessionID = Args[1];

	let ItemID = Args[2];

	if (SessionID && typeof SessionID === "object") {
		const Item = SessionID;

		SessionID =
			Item._sessionId ?? Item.sessionId ?? Item.SessionId ?? undefined;

		ItemID = Item._itemId ?? Item.itemId ?? Item.ItemId ?? undefined;
	}

	if (typeof SessionID !== "string" || typeof ItemID !== "string") {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHierarchyItem:${Method}`,
		);
	}

	return [Handle, SessionID, ItemID];
};
