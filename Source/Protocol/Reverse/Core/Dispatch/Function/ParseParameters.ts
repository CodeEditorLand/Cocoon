/**
 * # Cocoon/Source/Protocol/Reverse/Core/Dispatch/Function/ParseParameters.ts: ParseParameters.
 *
 * @module Protocol/Reverse/Core/Dispatch/Function/ParseParameters
 */

import { DecodeBoundaryJSON } from "@codeeditorland/common/Target/Function/Boundary.js";

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Parses the gRPC handler's JSON parameter text through the shared boundary runtime. */

export default (Parameters: string, Method: string): any => {

	if (typeof Parameters !== "string" || Parameters.trim().length === 0) {
		return undefined;
	}

	const Decoded = DecodeBoundaryJSON(Parameters);

	if (!Decoded.Accept) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:InvalidJSON:${Method}`,
		);
	}

	return Decoded.Value;
};
