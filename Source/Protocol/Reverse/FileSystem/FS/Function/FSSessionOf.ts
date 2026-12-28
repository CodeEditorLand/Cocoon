/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/FS/Function/FSSessionOf.ts: FSSessionOf.
 *
 * @module Protocol/Reverse/FileSystem/FS/Function/FSSessionOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import FSRecordOf from "./FSRecordOf.js";

/** Extracts a file-system watch session (number or string key). */

export default (Payload: any, Method: string): number | string => {

	const Record = FSRecordOf(Payload);

	const Raw =
		Record.session ?? Record.sessionId ?? Record.sessionID ?? Record.id;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && Raw.length > 0) {
		return /^-?\d+(?:\.\d+)?$/.test(Raw) ? Number(Raw) : Raw;
	}

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingSession:${Method}`,
	);
};
