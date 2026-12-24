/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Fs/Function/FsFdOf.ts: FsFdOf.
 *
 * @module Protocol/Reverse/FileSystem/Fs/Function/FsFdOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import FsRecordOf from "./FsRecordOf.js";

/** Extracts a numeric file descriptor from a file-system request. */

export default (Payload: any, Method: string): number => {
	const Record = FsRecordOf(Payload);

	const Raw =
		Record.fd ??
		Record.fileDescriptor ??
		Record.descriptor ??
		Record.handleFd;

	const Fd =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^\d+$/.test(Raw)
				? Number(Raw)
				: NaN;

	if (!Number.isFinite(Fd) || Fd < 0) {
		throw new GrpcError(
			GrpcStatus.InvalidArgument,

			`Cocoon:Reverse:MissingFileDescriptor:${Method}`,
		);
	}

	return Fd;
};
