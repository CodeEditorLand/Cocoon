/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/ParseParameters.ts: ParseParameters.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/ParseParameters
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Parses the gRPC handler's JSON parameter text. */

export default (Parameters: string, Method: string): any => {

	if (typeof Parameters !== "string" || Parameters.trim().length === 0) {
		return undefined;
	}

	try {
		return JSON.parse(Parameters);
	} catch {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidJson:${Method}`,
		);
	}
};
