/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/TerminalMirrors.ts: TerminalMirrors.
 *
 * @module Protocol/Reverse/Terminal/State/TerminalMirrors
 */

import type ReverseState from "../../Contract/Interface/ReverseState.js";

import type ReverseTerminalMirror from "../../Contract/Interface/ReverseTerminalMirror.js";

/** Terminal mirrors per dispatcher state (one per ext-host connection). */

const TerminalMirrors = new WeakMap<ReverseState, ReverseTerminalMirror>();

export default TerminalMirrors;
