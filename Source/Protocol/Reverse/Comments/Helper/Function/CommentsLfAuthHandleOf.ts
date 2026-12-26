/**
 * # Cocoon/Source/Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthHandleOf.ts: CommentsLfAuthHandleOf.
 *
 * @module Protocol/Reverse/Comments/Helper/Function/CommentsLfAuthHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Coerces a numeric ext-host comment handle (number or numeric string). */

export default (Value: any, Method: string): number => {

	const Raw =
		typeof Value === "string" && /^\d+$/.test(Value)

			? Number(Value)

			: Value;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingHandle:${Method}`,
	);
};
