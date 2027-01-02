/**
 * # Cocoon/Test/RelayIntegration/Function/DisabledRoutes.ts: test body proving disabled routes R1/R2/R4 refuse before socket.
 *
 * @module Test/RelayIntegration/Function/DisabledRoutes
 */

import { expect } from "vitest";

import CreateRelay from "../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import ForwardRoute from "../Value/ForwardRoute.js";

import ClearEnvironment from "./ClearEnvironment.js";

import SetEnvironment from "./SetEnvironment.js";

import StartServer from "./StartServer.js";

/** Assert R1, R2 and R4 reject `Relay:Policy:Disabled:<route>` and the live server sees zero requests. */
export default async (): Promise<void> => {
	ClearEnvironment();

	const Server = await StartServer("session-secret");

	try {
		for (const RouteName of ["R1", "R2", "R4"]) {
			ClearEnvironment();

			SetEnvironment("LandRoute", RouteName);

			SetEnvironment("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

			SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

			await expect(
				CreateRelay({ Timeout: 2000 })(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					[],

					ForwardRoute,
				),

				RouteName,
			).rejects.toThrow(`Relay:Policy:Disabled:${RouteName}`);
		}

		expect(Server.Requests).toHaveLength(0);
	} finally {
		await Server.Close();
	}
};
