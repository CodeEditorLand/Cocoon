/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/TerminalStringOf.ts: TerminalStringOf.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/TerminalStringOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts a required string terminal argument (empty string is valid). */

export default (
	Value: any,

	Method: string,

	Field: string,
): string => {

	if (typeof Value === "string") return Value;

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:Missing${Field}:${Method}`,
	);
};
