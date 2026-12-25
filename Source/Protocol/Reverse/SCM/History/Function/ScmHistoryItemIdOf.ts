/**
 * # Cocoon/Source/Protocol/Reverse/SCM/History/Function/ScmHistoryItemIdOf.ts: ScmHistoryItemIdOf.
 *
 * @module Protocol/Reverse/SCM/History/Function/ScmHistoryItemIdOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

/** Extracts a required SCM history-item id from a payload. */

export default (
	Payload: any,

	Method: string,

	Field: string,
): string => {
	const Raw = Payload?.[Field] ?? Payload?.historyItemId ?? Payload?.id;

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHistoryItemId:${Method}`,
	);
};
