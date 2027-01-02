/**
 * # Cocoon/Test/DropFileData/Function/ResetEnvironment.ts: restores process.env and `globalThis._VSCODE_FILE_ROOT` and resets the Vitest module graph after each drop-file test.
 *
 * @module Test/DropFileData/Function/ResetEnvironment
 */

import { vi } from "vitest";

import { RestoreEnvironment } from "../../Support/Environment.js";
import OriginalFileRoot from "../Value/OriginalFileRoot.js";

/** Restore saved environment values and the original file root, then drop mocked modules. */
export default (): void => {
	RestoreEnvironment();

	(globalThis as any)._VSCODE_FILE_ROOT = OriginalFileRoot;

	vi.resetModules();

	vi.doUnmock("node:http2");
};
