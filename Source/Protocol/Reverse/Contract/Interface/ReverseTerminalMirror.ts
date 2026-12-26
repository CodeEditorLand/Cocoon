/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseTerminalMirror.ts: ReverseTerminalMirror.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseTerminalMirror
 */

import type ReverseTerminalPhase from "../Type/ReverseTerminalPhase.js";

/** Per-dispatcher mirror of the terminal ids announced by the workbench. */

export default interface ReverseTerminalMirror {

	/** Live terminal ids keyed by their string form. */
	readonly Live: Map<string, string | number>;

	/** Lifecycle phase per terminal id (including closed ids). */
	readonly Phases: Map<string, ReverseTerminalPhase>;

	/** IDs announced as closed, kept so late input/selection errors explicitly. */
	readonly Closed: Set<string>;

	/** Last default profile accepted from the workbench. */
	DefaultProfile: any;

	/** Last automation default profile accepted from the workbench. */
	AutomationProfile: any;
}
