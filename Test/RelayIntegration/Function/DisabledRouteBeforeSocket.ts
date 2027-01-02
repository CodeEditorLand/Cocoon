/**
 * # Cocoon/Test/RelayIntegration/Function/DisabledRouteBeforeSocket.ts: test body proving R1 refuses a disabled route before any socket opens.
 *
 * @module Test/RelayIntegration/Function/DisabledRouteBeforeSocket
 */

import { expect } from "vitest";

import CreateRelay from "../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import ForwardRoute from "../Value/ForwardRoute.js";

import SetEnvironment from "./SetEnvironment.js";

/** Assert an explicit-address hook on R1 rejects `Relay:Policy:Disabled:R1`. */
export default async (): Promise<void> => {
	SetEnvironment("LandRoute", "R1");

	const Relay = CreateRelay({
		Address: "127.0.0.1:1",
		Token: "test-token",
	});

	await expect(
		Relay(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			["cmd"],

			ForwardRoute,
		),
	).rejects.toThrow(/Relay:Policy:Disabled:R1/);
};
