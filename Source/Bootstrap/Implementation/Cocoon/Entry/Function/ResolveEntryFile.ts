/**
 * # Cocoon/Source/Bootstrap/Implementation/Cocoon/Entry/Function/ResolveEntryFile.ts: locates a compiled worker or child entry file.
 *
 * @module Bootstrap/Cocoon/Entry/Function/ResolveEntryFile
 *
 * ## Contract
 *
 * - `ResolveEntryFile(Relative) -> string`: returns the absolute file path of the
 *   entry named relative to the Cocoon bootstrap root
 *   (`Worker/Entry/WorkerEntry.js`, `Worker/Entry/BrowserWorkerEntry.js`,
 *   `Stdio/Entry/StdioChildEntry.js`).
 * - Tries the bundled layout (`<bootstrap>/<Relative>` beside `Main.js`), the
 *   compiled tree layout (`<bootstrap>/<Relative>` from `Entry/Function/`), and
 *   the development source layout (`<Relative>` with a `.ts` extension when the
 *   source tree runs directly under Node's type stripping).
 * - Throws `Cocoon:Entry:Missing:<Relative>` when no candidate exists.
 *
 * ## Limits
 *
 * - Checks file existence only; it does not validate the entry contents.
 */

import { existsSync } from "node:fs";

import { fileURLToPath } from "node:url";

/** Returns the absolute path of the named bootstrap entry file. */
export default (Relative: string): string => {

	const Source = Relative.replace(/\.js$/, ".ts");

	for (const Candidate of [
		new URL(`./${Relative}`, import.meta.url),

		new URL(`../../${Relative}`, import.meta.url),

		new URL(`../../${Source}`, import.meta.url),
	]) {
		if (existsSync(Candidate)) return fileURLToPath(Candidate);
	}

	throw new Error(`Cocoon:Entry:Missing:${Relative}`);
};
