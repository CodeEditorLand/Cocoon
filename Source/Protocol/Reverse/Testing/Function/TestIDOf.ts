/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/TestIDOf.ts: TestIDOf.
 *
 * @module Protocol/Reverse/Testing/Function/TestIDOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

/** Extracts a required test id. */

export default (Payload: any, Method: string): string => {

	const Raw =
		Payload?.testId ??
		Payload?.testID ??
		Payload?.extId ??
		Payload?.id ??
		(typeof Payload === "string"
			? Payload
			: Array.isArray(Payload)
				? Payload[0]
				: undefined);

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return String(Raw);

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingTestId:${Method}`,
	);
};
