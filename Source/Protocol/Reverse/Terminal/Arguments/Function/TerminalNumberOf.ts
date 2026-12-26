/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/TerminalNumberOf.ts: TerminalNumberOf.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/TerminalNumberOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

/** Extracts a finite numeric terminal argument (numeric strings coerced). */

export default (
	Value: any,

	Method: string,

	Field: string,
): number => {

	const Parsed =
		typeof Value === "number"
			? Value
			: typeof Value === "string" && Value.trim().length > 0
				? Number(Value)

				: NaN;

	if (!Number.isFinite(Parsed)) {
		throw new gRPCError(
			gRPCStatus.InvalidArgument,

			`Cocoon:Reverse:Missing${Field}:${Method}`,
		);
	}

	return Parsed;
};
