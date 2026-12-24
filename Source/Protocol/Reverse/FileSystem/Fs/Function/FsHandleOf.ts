/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Fs/Function/FsHandleOf.ts: FsHandleOf.
 *
 * @module Protocol/Reverse/FileSystem/Fs/Function/FsHandleOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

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
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingHandle:${Method}`,
		);
	}

	return Handle;
};
