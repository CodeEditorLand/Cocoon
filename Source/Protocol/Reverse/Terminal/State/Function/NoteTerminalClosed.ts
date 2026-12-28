/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/Function/NoteTerminalClosed.ts: NoteTerminalClosed.
 *
 * @module Protocol/Reverse/Terminal/State/Function/NoteTerminalClosed
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import TerminalKeyOf from "./TerminalKeyOf.js";

import TerminalMirrorOf from "./TerminalMirrorOf.js";

/** Records a terminal closed by the workbench or by process exit. */

export default (
	State: ReverseState,

	ID: string | number,
): void => {

	const Mirror = TerminalMirrorOf(State);

	const Key = TerminalKeyOf(ID);

	Mirror.Live.delete(Key);

	Mirror.Phases.set(Key, "Closed");

	Mirror.Closed.add(Key);
};
