/**
 * # Cocoon/Source/Protocol/InitData/Interface/InitDataLifecycle.ts: forward-only init-data state machine.
 *
 * @module Protocol/InitData/Interface/InitDataLifecycle
 */

import type InitDataPhase from "../Type/InitDataPhase.js";

/** Forward-only init-data state machine. */
export default interface InitDataLifecycle {

	/** Current phase. */
	Phase(): InitDataPhase;

	/** Every phase recorded so far, starting at `InitDataBuilt`. */
	Transitions(): readonly InitDataPhase[];

	/** Advances one phase; throws once `Delivered` is reached. */
	Advance(): InitDataPhase;
}
