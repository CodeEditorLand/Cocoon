/**
 * # Cocoon/Test/MainThreadOwnership/Function/ResetEnvironment.ts: restores process.env and resets the Vitest module graph after each MainThread ownership test.
 *
 * @module Test/MainThreadOwnership/Function/ResetEnvironment
 */

import { vi } from "vitest";

import { RestoreEnvironment } from "../../Support/Environment.js";

/** Restore saved environment values, then drop mocked relay modules. */
export default (): void => {
	RestoreEnvironment();

	vi.resetModules();

	vi.doUnmock(
		"../../../Source/Protocol/Server/Function/Notification/RelayNotificationToMountain.js",
	);

	vi.doUnmock("../../../Source/Protocol/Relay/Function/Flow/Shared.js");
};
