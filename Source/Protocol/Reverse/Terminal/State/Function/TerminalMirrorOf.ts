/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/Function/TerminalMirrorOf.ts: TerminalMirrorOf.
 *
 * @module Protocol/Reverse/Terminal/State/Function/TerminalMirrorOf
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import type ReverseTerminalMirror from "../../../Contract/Interface/ReverseTerminalMirror.js";

import TerminalMirrors from "../TerminalMirrors.js";

import NewTerminalMirror from "./NewTerminalMirror.js";

/** Returns (creating on first use) the terminal mirror for `State`. */

export default (State: ReverseState): ReverseTerminalMirror => {

	if (State.Terminals) return State.Terminals;

	let Mirror = TerminalMirrors.get(State);

	if (!Mirror) {
		Mirror = NewTerminalMirror();

		TerminalMirrors.set(State, Mirror);
	}

	return Mirror;
};
