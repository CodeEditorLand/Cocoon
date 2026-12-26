/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/Arguments/Function/TerminalIDOf.ts: TerminalIDOf.
 *
 * @module Protocol/Reverse/Terminal/Arguments/Function/TerminalIDOf
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import TerminalRecordOf from "./TerminalRecordOf.js";

/** Extracts a required terminal id from a terminal payload. */

export default (Payload: any, Method: string): string | number => {

	const Record = TerminalRecordOf(Payload);

	const Raw =
		typeof Record === "object" && Record !== null
			? (Record.id ?? Record.terminalId ?? Record.handle)

			: Record;

	if (typeof Raw === "number" && Number.isFinite(Raw)) return Raw;

	if (typeof Raw === "string" && Raw.length > 0) return Raw;

	throw new gRPCError(
		gRPCStatus.InvalidArgument,

		`Cocoon:Reverse:MissingTerminalId:${Method}`,
	);
};
