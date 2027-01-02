/**
 * # Cocoon/Test/Relay/Function/DisabledPolicy.ts: test body proving a Disabled policy refuses before opening a socket.
 *
 * @module Test/Relay/Function/DisabledPolicy
 */

import { expect, vi } from "vitest";

import MountainRoute from "../Value/MountainRoute.js";

import SetEnvironment from "./SetEnvironment.js";

/** Assert R1 rejects disabled-route calls without calling `connect`. */
export default async (): Promise<void> => {
	const Connect = vi.fn();

	vi.doMock("node:http2", () => ({ connect: Connect }));

	vi.resetModules();

	SetEnvironment("LandRoute", "R1");

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	await expect(
		CreateRelay({
			Address: "127.0.0.1:50051",
		})(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Policy:Disabled:R1");

	expect(Connect).not.toHaveBeenCalled();
};
