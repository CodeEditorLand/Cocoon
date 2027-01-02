/**
 * # Cocoon/Test/Relay/Function/ResetEnvironment.ts: restores process.env and resets the Vitest module graph after each Relay transport test.
 *
 * @module Test/Relay/Function/ResetEnvironment
 */

import { vi } from "vitest";

import SavedEnvironment from "../Value/SavedEnvironment.js";

/** Restore saved environment values, then drop mocked modules. */
export default (): void => {
	for (const [Key, Value] of SavedEnvironment) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	SavedEnvironment.clear();

	vi.resetModules();

	vi.doUnmock("node:http2");
};
