/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/OperationUUIDOf.ts: OperationUUIDOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/OperationUUIDOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts a required drag-operation UUID. */

export default (Payload: any, Method: string): string => {

	const Raw = Payload?.operationUuid ?? Payload?.operationID ?? Payload?.uuid;

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingOperationUuid:${Method}`,
	);
};
