/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseQuickInputMirror.ts: ReverseQuickInputMirror.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseQuickInputMirror
 */

import type ReverseQuickInputSession from "./ReverseQuickInputSession.js";

/** Per-dispatcher quick-input mirror (sessions and resolved requests). */

export default interface ReverseQuickInputMirror {

	/** Sessions keyed by numeric session id string. */
	readonly Sessions: Map<string, ReverseQuickInputSession>;

	/** Number of `$show` promises resolved by Sky. */
	ResolvedShows: number;

	/** Number of `$input` promises resolved by Sky. */
	ResolvedInputs: number;

	/** Number of `$validateInput` round trips forwarded. */
	Validations: number;
}
