/**
 * # Cocoon/Test/DropFileData/Value/RestFixtureRoot.ts: resolves the Rest output fixture tree for the drop-file Relay test.
 *
 * @module Test/DropFileData/Value/RestFixtureRoot
 */

import path from "node:path";

import { fileURLToPath } from "node:url";

/** Absolute path to `Test/Fixtures/Rest`, the Rest fixture tree for drop-file replies. */
export default path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),

	"../../Fixtures/Rest",
);
