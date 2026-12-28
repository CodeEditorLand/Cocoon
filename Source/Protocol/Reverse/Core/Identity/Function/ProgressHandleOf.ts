/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/ProgressHandleOf.ts: ProgressHandleOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/ProgressHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts a progress handle, coercing Sky's stringified numeric handles. */

export default (Payload: any, Method: string): string | number => {

	const Raw = Payload?.handle ?? Payload?.id;

	if (typeof Raw === "number" && Number.isFinite(Raw)) {
		return Raw;
	}

	if (typeof Raw !== "string" || Raw.length === 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return /^\d+$/.test(Raw) ? Number(Raw) : Raw;
};
