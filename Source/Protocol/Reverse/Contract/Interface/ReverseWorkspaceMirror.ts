/**
 * # Cocoon/Source/Protocol/Reverse/Contract/Interface/ReverseWorkspaceMirror.ts: ReverseWorkspaceMirror.
 *
 * @module Protocol/Reverse/Contract/Interface/ReverseWorkspaceMirror
 */

import type ReverseWorkspacePhase from "../Type/ReverseWorkspacePhase.js";

/**
 * Per-dispatcher workspace mirror. `Signature` is the last accepted
 * `(folders, configuration, mode)` key; it suppresses the duplicate Mountain
 * delta / workbench snapshot pair.
 */

export default interface ReverseWorkspaceMirror {

	/** Last accepted (or acknowledged duplicate) state-machine phase. */
	Phase: ReverseWorkspacePhase;

	/** Last accepted `WorkbenchMode` (1 Editor, 2 Agents). */
	Mode: number;

	/** Signature of the last accepted snapshot (`undefined` before load). */
	Signature: string | undefined;
}
