/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/WrapFailure.ts: WrapFailure.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/WrapFailure
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

/** Wraps a handler failure while preserving explicit `GrpcError`s. */

export default (Method: string, Failure: unknown): GrpcError => {
	if (Failure instanceof GrpcError) {
		return Failure;
	}

	const Detail = Failure instanceof Error ? Failure.message : String(Failure);

	return new GrpcError(
		GrpcStatus.Internal,

		`Cocoon:Reverse:Failed:${Method}:${Detail}`,
	);
};
