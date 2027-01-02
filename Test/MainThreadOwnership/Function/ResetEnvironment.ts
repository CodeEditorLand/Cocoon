/**
 * # Cocoon/Test/MainThreadOwnership/Function/ResetEnvironment.ts: restores process.env and resets the Vitest module graph after each MainThread ownership test.
 *
 * @module Test/MainThreadOwnership/Function/ResetEnvironment
 */

import { vi } from "vitest";

import SavedEnvironment from "../Value/SavedEnvironment.js";

/** Restore saved environment values, then drop mocked relay modules. */
export default (): void => {
	for (const [Key, Value] of SavedEnvironment) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	SavedEnvironment.clear();

	vi.resetModules();

	vi.doUnmock(
		"../../../Source/Protocol/Server/Function/Notification/RelayNotificationToMountain.js",
	);

	vi.doUnmock("../../../Source/Protocol/Relay/Function/Flow/Shared.js");
};
