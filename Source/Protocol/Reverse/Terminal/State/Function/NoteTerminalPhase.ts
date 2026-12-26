/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/Function/NoteTerminalPhase.ts: NoteTerminalPhase.
 *
 * @module Protocol/Reverse/Terminal/State/Function/NoteTerminalPhase
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import type ReverseTerminalPhase from "../../../Contract/Type/ReverseTerminalPhase.js";

import TerminalKeyOf from "./TerminalKeyOf.js";

import TerminalMirrorOf from "./TerminalMirrorOf.js";

/** Records the current lifecycle phase of one terminal. */

export default (
	State: ReverseState,

	ID: string | number,

	Phase: ReverseTerminalPhase,
): void => {

	TerminalMirrorOf(State).Phases.set(TerminalKeyOf(ID), Phase);
};
