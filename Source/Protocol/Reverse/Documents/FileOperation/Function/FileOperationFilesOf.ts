/**
 * # Cocoon/Source/Protocol/Reverse/Documents/FileOperation/Function/FileOperationFilesOf.ts: FileOperationFilesOf.
 *
 * @module Protocol/Reverse/Documents/FileOperation/Function/FileOperationFilesOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts the `{ files }` list from a file-operation notification. */

export default (Payload: any, Method: string): any[] => {

	const Raw = Array.isArray(Payload)

		? Payload[0]
		: (Payload?.files ?? Payload);

	if (!Array.isArray(Raw)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:MissingFiles:${Method}`,
		);
	}

	return Raw;
};
