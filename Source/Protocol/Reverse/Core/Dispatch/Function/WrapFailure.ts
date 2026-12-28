/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/WrapFailure.ts: WrapFailure.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/WrapFailure
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Wraps a handler failure while preserving explicit `gRPCError`s. */

export default (Method: string, Failure: unknown): gRPCError => {

	if (Failure instanceof gRPCError) {
		return Failure;
	}

	return new gRPCError(
		gRPCStatus.Internal,

		`Cocoon:Reverse:Failed:${Method}:${Failure instanceof Error ? Failure.message : String(Failure)}`,
	);
};
