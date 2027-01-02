/**
 * # Cocoon/Test/Relay/Function/LoopbackBridgePolicy.ts: test body proving Loopback and Bridge policies refuse non-loopback addresses and missing tokens before opening a socket.
 *
 * @module Test/Relay/Function/LoopbackBridgePolicy
 */

import { expect, vi } from "vitest";

import MountainRoute from "../Value/MountainRoute.js";

import SetEnvironment from "./SetEnvironment.js";

/** Assert R3 and R24 refuse non-loopback hosts and missing tokens without calling `connect`. */
export default async (): Promise<void> => {
	const Connect = vi.fn();

	vi.doMock("node:http2", () => ({ connect: Connect }));

	vi.resetModules();

	SetEnvironment("LandRoute", "R3");

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	SetEnvironment("MOUNTAIN_ENABLE_TLS", undefined);

	const { default: CreateRelay } = await import(
		"../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js"
	);

	await expect(
		CreateRelay({ Address: "10.0.0.5:50051" })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Address:non_loopback:10.0.0.5");

	expect(Connect).not.toHaveBeenCalled();

	SetEnvironment("VINE_AUTH_TOKEN", undefined);

	await expect(
		CreateRelay({ Address: "127.0.0.1:50051" })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Policy:Token:missing:R3");

	expect(Connect).not.toHaveBeenCalled();

	SetEnvironment("LandRoute", "R24");

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	await expect(
		CreateRelay({ Address: "192.168.1.9:50051" })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Address:non_loopback:192.168.1.9");

	expect(Connect).not.toHaveBeenCalled();

	SetEnvironment("VINE_AUTH_TOKEN", undefined);

	await expect(
		CreateRelay({ Address: "127.0.0.1:50051" })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],

			MountainRoute,
		),
	).rejects.toThrow("Relay:Policy:Token:missing:R24");

	expect(Connect).not.toHaveBeenCalled();
};
