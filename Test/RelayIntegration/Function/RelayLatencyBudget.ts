/**
 * # Cocoon/Test/RelayIntegration/Function/RelayLatencyBudget.ts: test body proving Relay executeCommand/provideHover/provideCompletionItems stay within the latency budget.
 *
 * @module Test/RelayIntegration/Function/RelayLatencyBudget
 */

import { expect } from "vitest";

import CreateRelay from "../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js";
import ForwardRoute from "../Value/ForwardRoute.js";
import ClearEnvironment from "./ClearEnvironment.js";
import SetEnvironment from "./SetEnvironment.js";
import StartServer from "./StartServer.js";

/** Assert the three mapped Relay methods resolve within 750 ms each against the live loopback server. */
export default async (): Promise<void> => {
	ClearEnvironment();

	const Server = await StartServer("session-secret");

	try {
		SetEnvironment("LandRoute", "R3");

		SetEnvironment("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

		SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

		const RawHook = CreateRelay({
			Timeout: 10000,
		});

		const Hook = (
			Surface: string,

			Method: string,

			Arguments: any[],
		): Promise<unknown> =>
			RawHook(Surface, Method, Arguments, ForwardRoute);

		const Methods: Array<[string, string, any[]]> = [
			[
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				["latency.command"],
			],

			[
				"ExtHostRPC/ExtHostLanguageFeaturesShape",

				"$provideHover",

				[1, { character: 1, line: 1 }],
			],

			[
				"ExtHostRPC/ExtHostLanguageFeaturesShape",

				"$provideCompletionItems",

				[1, { character: 1, line: 1 }, 0],
			],
		];

		for (const [Shape, Method, Args] of Methods) {
			const Started = performance.now();

			const Result = await Hook(Shape, Method, Args);

			const Elapsed = performance.now() - Started;

			expect(Result.method, Method).toBe(Method.replace(/^\$/, ""));

			expect(Elapsed, `${Method} latency`).toBeLessThan(750);
		}

		expect(Server.Requests).toHaveLength(3);
	} finally {
		await Server.Close();
	}
};
