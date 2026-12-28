/**
 * # Cocoon/Source/Protocol/Reverse/Terminal/State/Function/NewTerminalMirror.ts: NewTerminalMirror.
 *
 * @module Protocol/Reverse/Terminal/State/Function/NewTerminalMirror
 */

import type ReverseTerminalMirror from "../../../Contract/Interface/ReverseTerminalMirror.js";

import type ReverseTerminalPhase from "../../../Contract/Type/ReverseTerminalPhase.js";

/** Creates an empty per-dispatcher terminal mirror. */

export default (): ReverseTerminalMirror => {

	return {
		AutomationProfile: undefined,

		Closed: new Set<string>(),

		DefaultProfile: undefined,

		Live: new Map<string, string | number>(),

		Phases: new Map<string, ReverseTerminalPhase>(),
	};
};
