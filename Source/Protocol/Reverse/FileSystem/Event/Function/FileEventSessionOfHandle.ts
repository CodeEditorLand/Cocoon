/**
 * # Cocoon/Source/Protocol/Reverse/FileSystem/Event/Function/FileEventSessionOfHandle.ts: FileEventSessionOfHandle.
 *
 * @module Protocol/Reverse/FileSystem/Event/Function/FileEventSessionOfHandle
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Parses the numeric session from an `fs-event-<session>` handle. */

export default (
	Handle: any,

	Method: string,
): number | undefined => {

	if (typeof Handle !== "string" || Handle.length === 0) {
		return undefined;
	}

	if (!Handle.startsWith("fs-event-")) {
		return undefined;
	}

	const SessionText = Handle.slice("fs-event-".length);

	const Session = Number(SessionText);

	if (SessionText.length === 0 || !Number.isFinite(Session)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidFileEventHandle:${Method}`,
		);
	}

	return Session;
};
