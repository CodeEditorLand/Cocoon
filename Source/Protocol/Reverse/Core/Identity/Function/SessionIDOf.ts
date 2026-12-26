/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/SessionIDOf.ts: SessionIDOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/SessionIDOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts a numeric quick-input session id. */

export default (Payload: any, Method: string): number => {

	const Raw =
		Payload?.sessionId ??
		Payload?.sessionID ??
		Payload?.instance ??
		Payload?.requestId ??
		Payload?.requestID ??
		Payload?.id ??
		(Array.isArray(Payload) ? Payload[0] : undefined);

	const ID =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^-?\d+$/.test(Raw)

				? Number(Raw)

				: NaN;

	if (!Number.isFinite(ID)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingSessionId:${Method}`,
		);
	}

	return ID;
};
