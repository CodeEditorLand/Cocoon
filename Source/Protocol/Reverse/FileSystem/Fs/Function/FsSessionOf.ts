/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Fs/Function/FsSessionOf.ts: FsSessionOf.
 *
 * @module Protocol/Reverse/FileSystem/Fs/Function/FsSessionOf
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import FsRecordOf from "./FsRecordOf.js";

/** Extracts a file-system watch session (number or string key). */

export default (Payload: any, Method: string): number | string => {
	const Record = FsRecordOf(Payload);

	const Raw =
		Record.session ?? Record.sessionId ?? Record.sessionID ?? Record.id;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && Raw.length > 0) {
		return /^-?\d+(?:\.\d+)?$/.test(Raw) ? Number(Raw) : Raw;
	}

	throw new GrpcError(
		GrpcStatus.InvalidArgument,

		`Cocoon:Reverse:MissingSession:${Method}`,
	);
};
