/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/FS/Function/FSHandleOf.ts: FSHandleOf.
 *
 * @module Protocol/Reverse/FileSystem/FS/Function/FSHandleOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts a numeric file-system provider handle. */

export default (Payload: any, Method: string): number => {

	const Raw = Array.isArray(Payload)

		? Payload[0]
		: (Payload?.handle ?? Payload?.providerHandle);

	const Handle =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^\d+$/.test(Raw)

				? Number(Raw)

				: NaN;

	if (!Number.isFinite(Handle) || Handle < 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
};
