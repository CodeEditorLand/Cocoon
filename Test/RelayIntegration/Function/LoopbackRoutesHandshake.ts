/**
 * # Cocoon/Test/RelayIntegration/Function/LoopbackRoutesHandshake.ts: test body proving loopback routes R3/R5/R33 handshake against a live HTTP/2 gRPC server.
 *
 * @module Test/RelayIntegration/Function/LoopbackRoutesHandshake
 */

import { expect } from "vitest";

import CreateRelay from "../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import ForwardRoute from "../Value/ForwardRoute.js";

import ClearEnvironment from "./ClearEnvironment.js";

import SetEnvironment from "./SetEnvironment.js";

import StartServer from "./StartServer.js";

/** Assert R3, R5 and R33 forward mapped methods, reject wrong and missing tokens before socket, and carry gRPC headers. */
export default async (): Promise<void> => {
	ClearEnvironment();

	const Server = await StartServer("session-secret");

	try {
		const Routes: Array<{
			Route: string;

			Dims: Record<string, string>;
		}> = [
			{
				Dims: {
					LandCompile: "Static,ExtensionHost",

					LandExtensionHost: "CocoonNode",

					LandShell: "Tauri",

					LandTransport: "TauriIPC",

					LandWorkbench: "Static",
				},

				Route: "R3",
			},
			{
				Dims: {
					LandCompile: "IPC",

					LandExtensionHost: "CocoonNode",

					LandShell: "Tauri",

					LandTransport: "TauriChannel",

					LandWorkbench: "Bundled",
				},

				Route: "R5",
			},
			{
				Dims: {
					LandCompile: "ExtensionHost",

					LandExtensionHost: "CocoonNode",

					LandShell: "Node",

					LandTransport: "WebSocketDirect",

					LandWorkbench: "None",
				},

				Route: "R33",
			},
		];

		for (const Entry of Routes) {
			ClearEnvironment();

			SetEnvironment("LandRoute", Entry.Route);

			for (const [Key, Value] of Object.entries(Entry.Dims)) {
				SetEnvironment(Key, Value);
			}

			SetEnvironment("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

			SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

			const RawHook = CreateRelay({ Timeout: 10000 });

			const Hook = (
				Surface: string,
				Method: string,
				Arguments: any[],
			): Promise<unknown> =>
				RawHook(Surface, Method, Arguments, ForwardRoute);

			expect(
				await Hook(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					["workbench.action.files.save"],
				),

				Entry.Route,
			).toEqual({
				args: ["workbench.action.files.save"],

				method: "executeCommand",

				path: "/Vine.CocoonService/ProcessMountainRequest",

				token: "session-secret",
			});

			expect(
				(
					await Hook(
						"ExtHostRPC/MainThreadDiaglogsShape",

						"$showOpenDialog",

						[{ title: "open" }],
					)
				).method,

				Entry.Route,
			).toBe("UserInterface.ShowOpenDialog");

			SetEnvironment("VINE_AUTH_TOKEN", "wrong-token");

			await expect(
				Hook(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					[],
				),

				`${Entry.Route} wrong token`,
			).rejects.toThrow("Relay:Status:16:invalid session token");

			SetEnvironment("VINE_AUTH_TOKEN", undefined);

			const CountBefore = Server.Requests.length;

			await expect(
				Hook(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					[],
				),

				`${Entry.Route} missing token`,
			).rejects.toThrow(`Relay:Policy:Token:missing:${Entry.Route}`);

			expect(Server.Requests.length).toBe(CountBefore);
		}

		expect(Server.Requests.length).toBeGreaterThanOrEqual(6);

		expect(Server.Requests[0]!.Path).toBe(
			"/Vine.CocoonService/ProcessMountainRequest",
		);

		expect(Server.Requests[0]!.Headers["content-type"]).toBe(
			"application/grpc",
		);

		expect(Server.Requests[0]!.Headers["te"]).toBe("trailers");

		expect(Server.Requests[0]!.Headers["x-vine-auth-token"]).toBe(
			"session-secret",
		);
	} finally {
		await Server.Close();
	}
};
