/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/Function/RequireLiveTerminal.ts: RequireLiveTerminal.
 *
 * @module Protocol/Reverse/Terminal/State/Function/RequireLiveTerminal
 */

import { gRPCError, gRPCStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import TerminalIDOf from "../../Arguments/Function/TerminalIDOf.js";

import TerminalKeyOf from "./TerminalKeyOf.js";

import TerminalMirrorOf from "./TerminalMirrorOf.js";

/** Extracts a terminal id and rejects ids never opened or already closed. */

export default (
	State: ReverseState,

	Payload: any,

	Method: string,
): string | number => {

	const ID = TerminalIDOf(Payload, Method);

	if (!TerminalMirrorOf(State).Live.has(TerminalKeyOf(ID))) {
		throw new gRPCError(
			gRPCStatus.NotFound,

			`Cocoon:Reverse:UnknownTerminalId:${Method}`,
		);
	}

	return ID;
};
