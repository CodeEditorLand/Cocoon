/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Worker/Function/ResolveWorkerEntry.ts: selects the upstream worker entry present in a Rest output.
 *
 * @module Bootstrap/Cocoon/Worker/Function/ResolveWorkerEntry
 *
 * ## Contract
 *
 * - `ResolveWorkerEntry(Out, Exists?) -> WorkerEntrySelection`: prefers the
 *   upstream browser DOM worker original
 *   `vs/workbench/api/worker/extensionHostWorker.js` (Rest flavor
 *   `ExtensionHostWorker`) when it exists under `Out`; otherwise selects the
 *   upstream Node entry `vs/workbench/api/node/extensionHostProcess.js`
 *   (Rest flavors `ExtensionHost`/`Static`/`IPC`/`Server`).
 * - `Exists` defaults to `fs.existsSync` and is injectable for tests.
 * - One selection rule is shared by every hosting plan and build flavor; the
 *   caller never branches on Reactor vs non-Reactor.
 *
 * ## Limits
 *
 * - Reads only the filesystem presence of the two upstream entries; it does
 *   not validate the Rest flavor marker or module contents.
 */

import fs from "node:fs";

import path from "node:path";

import type WorkerEntrySelection from "../Interface/WorkerEntrySelection.js";

/** Tree-relative upstream browser DOM worker entry. */
export const BrowserWorkerEntry =
	"vs/workbench/api/worker/extensionHostWorker.js";

/** Tree-relative upstream Node extension-host entry. */
export const NodeWorkerEntry = "vs/workbench/api/node/extensionHostProcess.js";

/** Selects the upstream worker entry present in `Out`. */
export default (
	Out: string,

	Exists: (Candidate: string) => boolean = fs.existsSync,
): WorkerEntrySelection => {

	if (Exists(path.join(Out, BrowserWorkerEntry))) {
		return { Kind: "Browser", Present: true, Relative: BrowserWorkerEntry };
	}

	return {
		Kind: "Node",

		Present: Exists(path.join(Out, NodeWorkerEntry)),

		Relative: NodeWorkerEntry,
	};
};
