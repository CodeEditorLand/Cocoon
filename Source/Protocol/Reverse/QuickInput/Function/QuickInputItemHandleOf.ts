/**
 * # Cocoon/Source/Protocol/Reverse/QuickInput/Function/QuickInputItemHandleOf.ts: QuickInputItemHandleOf.
 *
 * @module Protocol/Reverse/QuickInput/Function/QuickInputItemHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../Server.js";

/** Extracts a quick-input item handle. */

export default (Payload: any, Method: string): number => {

	const Raw =
		Payload?.itemHandle ??
		Payload?.item ??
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

			`Cocoon:Reverse:MissingItemHandle:${Method}`,
		);
	}

	return Handle;
};
