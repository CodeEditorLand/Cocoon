/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/SessionIdOf.ts: SessionIdOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/SessionIdOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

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

	const Id =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^-?\d+$/.test(Raw)
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Id)) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingSessionId:${Method}`,
		);
	}

	return Id;
};
