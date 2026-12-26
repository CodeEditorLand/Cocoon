/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/FS/Function/FSFDOf.ts: FSFDOf.
 *
 * @module Protocol/Reverse/FileSystem/FS/Function/FSFDOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import FSRecordOf from "./FSRecordOf.js";

/** Extracts a numeric file descriptor from a file-system request. */

export default (Payload: any, Method: string): number => {

	const Record = FSRecordOf(Payload);

	const Raw =
		Record.fd ??
		Record.fileDescriptor ??
		Record.descriptor ??
		Record.handleFd;

	const FD =
		typeof Raw === "number"
			? Raw
			: typeof Raw === "string" && /^\d+$/.test(Raw)

				? Number(Raw)

				: NaN;

	if (!Number.isFinite(FD) || FD < 0) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingFileDescriptor:${Method}`,
		);
	}

	return FD;
};
