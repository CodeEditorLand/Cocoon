/**
 * # Cocoon/Source/Protocol/Reverse/Testing/Function/TestIdOf.ts: TestIdOf.
 *
 * @module Protocol/Reverse/Testing/Function/TestIdOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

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

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingTestId:${Method}`,
	);
};
