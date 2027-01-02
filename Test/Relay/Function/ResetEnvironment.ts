/**
 * # Cocoon/Test/Relay/Function/ResetEnvironment.ts: restores process.env and resets the Vitest module graph after each Relay transport test.
 *
 * @module Test/Relay/Function/ResetEnvironment
 */

import { vi } from "vitest";

import { RestoreEnvironment } from "../../Support/Environment.js";

/** Restore saved environment values, then drop mocked modules. */
export default (): void => {
	RestoreEnvironment();

	vi.resetModules();

	vi.doUnmock("node:http2");
};
