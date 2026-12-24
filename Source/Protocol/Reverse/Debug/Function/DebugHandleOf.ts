/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Function/DebugHandleOf.ts: DebugHandleOf.
 *
 * @module Protocol/Reverse/Debug/Function/DebugHandleOf
 */

import { GrpcError, GrpcStatus } from "../../../Server.js";

/** Extracts a numeric debug provider/factory handle. */

export default (Value: any, Method: string): number => {
	const Handle =
		typeof Value === "number"
			? Value
			: typeof Value === "string" && /^\d+$/.test(Value)
				? Number(Value)
				: NaN;

	if (!Number.isFinite(Handle) || Handle < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
};
