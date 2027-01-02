/**
 * # Cocoon/Test/Latency/Function/LiveRelay.ts: test body proving live HTTP/2 Relay calls stay within their budgets.
 *
 * @module Test/Latency/Function/LiveRelay
 */

import * as http2 from "node:http2";

import { expect } from "vitest";

import Measure from "../../../Source/Protocol/Latency/Function/Measure.js";

import LatencyBudgets from "../../../Source/Protocol/Latency/Value/LatencyBudgets.js";

import DecodeRequest from "../../../Source/Protocol/Relay/Function/Codec/DecodeRequest.js";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import Unframe from "../../../Source/Protocol/Relay/Function/Codec/Unframe.js";

import CreateRelay from "../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import type LiveServer from "../Interface/LiveServer.js";

import MountainRoute from "../Value/MountainRoute.js";

import SetEnvironment from "./SetEnvironment.js";

/** Serve one loopback HTTP/2 gRPC exchange per call and assert the Relay budgets. */
export default async (): Promise<void> => {
	SetEnvironment("LandRoute", "R3");

	SetEnvironment("LandShell", "Tauri");

	SetEnvironment("LandWorkbench", "Static");

	SetEnvironment("LandExtensionHost", "CocoonNode");

	SetEnvironment("LandTransport", "TauriIPC");

	SetEnvironment("LandCompile", "Static,ExtensionHost");

	SetEnvironment("VINE_AUTH_TOKEN", "session-secret");

	const Server = await (async (Token: string): Promise<LiveServer> => {
		const State = { Requests: 0 };

		const Handler = (
			Stream: http2.ServerHttp2Stream,

			Headers: http2.IncomingHttpHeaders,
		) => {
			const Chunks: Buffer[] = [];

			Stream.on("data", (Chunk: Buffer) =>
				Chunks.push(Buffer.from(Chunk)),
			);

			Stream.on("error", () => {});

			Stream.on("end", () => {
				const Message = Unframe(Buffer.concat(Chunks))!;

				const Decoded = DecodeRequest(Message);

				if (Headers["x-vine-auth-token"] !== Token) {
					Stream.respond(
						{
							":status": 200,
							"content-type": "application/grpc",
						},

						{ waitForTrailers: true },
					);

					Stream.on("wantTrailers", () => {
						Stream.sendTrailers({ "grpc-status": "16" });
					});

					Stream.end();

					return;
				}

				State.Requests += 1;

				Stream.respond(
					{ ":status": 200, "content-type": "application/grpc" },

					{ waitForTrailers: true },
				);

				Stream.on("wantTrailers", () => {
					Stream.sendTrailers({ "grpc-status": "0" });
				});

				Stream.end(
					Frame(
						EncodeResponse(
							Decoded.RequestIdentifier,

							Buffer.from(
								JSON.stringify({ method: Decoded.Method }),

								"utf8",
							),
						),
					),
				);
			});
		};

		const Server = http2.createServer();

		Server.on("error", () => {});

		Server.on("stream", Handler);

		await new Promise<void>((Resolve) =>
			Server.listen(0, "127.0.0.1", () => Resolve()),
		);

		return {
			Close: () =>
				new Promise<void>((Resolve) => {
					Server.close(() => Resolve());
				}),

			Port: (Server.address() as any).port,

			get Requests() {
				return State.Requests;
			},
		};
	})("session-secret");

	try {
		SetEnvironment("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

		const Hook = CreateRelay({ Timeout: 10000 });

		const Cases: Array<[string, string, any[], number]> = [
			[
				"ExtHostRPC/MainThreadCommandsShape",
				"$executeCommand",
				["latency.command"],
				LatencyBudgets.RelayExecuteCommandMs,
			],

			[
				"ExtHostRPC/ExtHostLanguageFeaturesShape",
				"$provideHover",
				[1, { character: 1, line: 1 }],
				LatencyBudgets.RelayProvideHoverMs,
			],

			[
				"ExtHostRPC/ExtHostLanguageFeaturesShape",
				"$provideCompletionItems",
				[1, { character: 1, line: 1 }, 0],
				LatencyBudgets.RelayProvideCompletionItemsMs,
			],
		];

		for (const [Shape, Method, Args, Budget] of Cases) {
			const { Ms, Result } = await Measure(() =>
				Hook(Shape, Method, Args, MountainRoute),
			);

			expect((Result as any).method, Method).toBe(
				Method.replace(/^\$/, ""),
			);

			expect(Ms, `${Method} budget`).toBeLessThan(Budget);
		}

		expect(Server.Requests).toBe(3);
	} finally {
		await Server.Close();
	}
};
