/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/ProfileIDOf.ts: ProfileIDOf.
 *
 * @module Protocol/Reverse/Testing/Function/ProfileIDOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

/** Extracts a required test-profile id. */

export default (Payload: any, Method: string): string | number => {

	const Raw =
		Payload?.profileId ??
		Payload?.profileID ??
		Payload?.profile ??
		(Array.isArray(Payload) ? Payload[1] : undefined);

	if (
		typeof Raw === "string" ||
		(typeof Raw === "number" && Number.isFinite(Raw))
	) {
		return Raw;
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingProfileId:${Method}`,
	);
};
