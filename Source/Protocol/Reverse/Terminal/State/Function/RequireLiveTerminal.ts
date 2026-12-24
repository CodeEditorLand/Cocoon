/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/Function/RequireLiveTerminal.ts: RequireLiveTerminal.
 *
 * @module Protocol/Reverse/Terminal/State/Function/RequireLiveTerminal
 */

import { GrpcError, GrpcStatus } from "../../../../Server.js";

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import TerminalIdOf from "../../Arguments/Function/TerminalIdOf.js";

import TerminalKeyOf from "./TerminalKeyOf.js";

import TerminalMirrorOf from "./TerminalMirrorOf.js";

/** Extracts a terminal id and rejects ids never opened or already closed. */

export default (
	State: ReverseState,

	Payload: any,

	Method: string,): string | number => {
	const Id = TerminalIdOf(Payload, Method);

	const Mirror = TerminalMirrorOf(State);

	if (!Mirror.Live.has(TerminalKeyOf(Id))) {
		throw new GrpcError(
			GrpcStatus.NotFound,

			`Cocoon:Reverse:UnknownTerminalId:${Method}`,
		);
	}

	return Id;
};
