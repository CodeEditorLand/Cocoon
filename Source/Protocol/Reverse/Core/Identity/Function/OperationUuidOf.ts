/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/OperationUuidOf.ts: OperationUuidOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/OperationUuidOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

/** Extracts a required drag-operation UUID. */

export default (Payload: any, Method: string): string => {
	const Raw = Payload?.operationUuid ?? Payload?.operationID ?? Payload?.uuid;

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingOperationUuid:${Method}`,
	);
};
