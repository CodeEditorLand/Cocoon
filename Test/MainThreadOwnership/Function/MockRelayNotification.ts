/**
 * # Cocoon/Test/MainThreadOwnership/Function/MockRelayNotification.ts: mocks `RelayNotificationToMountain` with a spying default export.
 *
 * @module Test/MainThreadOwnership/Function/MockRelayNotification
 */

import { vi } from "vitest";

/** Mock the Mountain notification relay module and return the Relay spy. */
export default () => {
	const Relay = vi.fn(async () => {});

	vi.doMock(
		"../../../Source/Protocol/Server/Function/Notification/RelayNotificationToMountain.js",

		() => ({ default: (...Arguments: unknown[]) => Relay(...Arguments) }),
	);

	return Relay;
};
