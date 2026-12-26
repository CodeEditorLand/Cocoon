/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/Function/NoteTerminalOpened.ts: NoteTerminalOpened.
 *
 * @module Protocol/Reverse/Terminal/State/Function/NoteTerminalOpened
 */

import type ReverseState from "../../../Contract/Interface/ReverseState.js";

import TerminalKeyOf from "./TerminalKeyOf.js";

import TerminalMirrorOf from "./TerminalMirrorOf.js";

/** Records a terminal announced by `$acceptTerminalOpened`. */

export default (
	State: ReverseState,

	ID: string | number,
): void => {

	const Mirror = TerminalMirrorOf(State);

	const Key = TerminalKeyOf(ID);

	Mirror.Closed.delete(Key);

	Mirror.Live.set(Key, ID);

	Mirror.Phases.set(Key, "PtyTerminalCreated");
};
