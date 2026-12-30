/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Interface/WorkerEntrySelection.ts: resolved upstream worker entry.
 *
 * @module Bootstrap/Cocoon/Worker/Interface/WorkerEntrySelection
 */

import type WorkerEntryKind from "../Type/WorkerEntryKind.js";

/** Resolved upstream worker entry for one Rest output tree. */
export default interface WorkerEntrySelection {

	/** Browser DOM worker original or the Node extension-host process. */
	readonly Kind: WorkerEntryKind;

	/** Tree-relative entry module under the Rest output. */
	readonly Relative: string;

	/** Whether the selected entry exists under the Rest output. */
	readonly Present: boolean;
}
