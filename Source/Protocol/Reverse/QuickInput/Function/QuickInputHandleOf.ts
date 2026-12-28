/**
 * # Cocoon/Source/Protocol/Reverse/QuickInput/Function/QuickInputHandleOf.ts: QuickInputHandleOf.
 *
 * @module Protocol/Reverse/QuickInput/Function/QuickInputHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

/** Extracts a quick-input handle (numeric, `-1` is the back button). */

export default (Payload: any, Method: string): number => {

	const Raw =
		Payload?.handle ??
		Payload?.buttonHandle ??
		(Array.isArray(Payload) ? Payload[1] : undefined);

	const Handle =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^-?\d+$/.test(Raw)

				? Number(Raw)

				: NaN;

	if (!Number.isFinite(Handle)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
};
