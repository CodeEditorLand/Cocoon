/**
 * # Cocoon/Test/RelayIntegration/Function/BridgeRouteHandshake.ts: test body proving the Bridge route R24 refuses a renderer-reply row without a sink, forwards an explicit Mountain route over loopback and refuses non-loopback before socket.
 *
 * @module Test/RelayIntegration/Function/BridgeRouteHandshake
 */

import { expect } from "vitest";

import CreateRelay from "../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import ForwardRoute from "../Value/ForwardRoute.js";

import ClearEnvironment from "./ClearEnvironment.js";

import SetEnvironment from "./SetEnvironment.js";

import StartServer from "./StartServer.js";

/** Assert R24 refuses `$executeCommand` with `NoRendererSink` before transport, forwards the explicit Mountain route over loopback and rejects non-loopback. */
export default async (): Promise<void> => {
	ClearEnvironment();

	const Server = await StartServer("session-secret");

	try {
		SetEnvironment("LandRoute", "R24");

		SetEnvironment("LandShell", "Tauri");

		SetEnvironment("LandWorkbench", "Static");

		SetEnvironment("LandExtensionHost", "CocoonNode");

		SetEnvironment("LandTransport", "TauriIPC");

		SetEnvironment("LandCompile", "Static,ExtensionHost");

		SetEnvironment("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

		SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

		await expect(
			CreateRelay({ Timeout: 10000 })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				["land.bridge"],
			),
		).rejects.toMatchObject({
			code: "common.transport.unavailable",

			message:
				"Cocoon:ReplyRouting:NoRendererSink:ExtHostRPC/MainThreadCommandsShape/$executeCommand",
		});

		expect(Server.Requests).toHaveLength(0);

		expect(
			await CreateRelay({ Timeout: 10000 })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				["land.bridge"],

				ForwardRoute,
			),
		).toEqual({
			args: ["land.bridge"],

			method: "executeCommand",

			path: "/Vine.CocoonService/ProcessMountainRequest",

			token: "session-secret",
		});

		expect(Server.Requests).toHaveLength(1);

		await expect(
			CreateRelay({
				Address: "192.168.1.9:50051",

				Timeout: 2000,
			})(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				ForwardRoute,
			),
		).rejects.toThrow("Relay:Address:non_loopback:192.168.1.9");

		expect(Server.Requests).toHaveLength(1);
	} finally {
		await Server.Close();
	}
};
