/**
 * # Cocoon/Source/Protocol/Reverse/Core/Identity/Function/HandleOf.ts: HandleOf.
 *
 * @module Protocol/Reverse/Core/Identity/Function/HandleOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts a non-empty webview handle from a payload. */

export default (Payload: any, Method: string): string | number => {

	const Handle = Payload?.handle;

	if (
		(typeof Handle !== "string" && typeof Handle !== "number") ||
		(typeof Handle === "string" && Handle.length === 0) ||
		(typeof Handle === "number" && !Number.isFinite(Handle))
	) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
};
