/**
 * # Cocoon/Test/RelayIntegration/Function/LoopbackForward.ts: test body proving an R3 loopback forwards one `Vine.CocoonService` request and resolves the JSON result.
 *
 * @module Test/RelayIntegration/Function/LoopbackForward
 */

import * as http2 from "node:http2";

import { expect } from "vitest";

import EncodeResponse from "../../../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";

import Frame from "../../../Source/Protocol/Relay/Function/Codec/Frame.js";

import CreateRelay from "../../../Source/Protocol/Relay/Function/Transport/CreateRelay.js";

import ForwardRoute from "../Value/ForwardRoute.js";

import ResetEnvironment from "./ResetEnvironment.js";

import SetEnvironment from "./SetEnvironment.js";

/** Serve one loopback gRPC exchange and assert the path, token and resolved JSON result. */
export default async (): Promise<void> => {
	const Requests: Array<{ Path: string; Token: string }> = [];

	const Server = http2.createServer();

	Server.on("stream", (Stream, Headers) => {
		const Chunks: Buffer[] = [];

		Stream.on("data", (Chunk: Buffer) => {
			Chunks.push(Chunk);
		});

		Stream.on("end", () => {
			Requests.push({
				Path: String(Headers[":path"]),

				Token: String(Headers["x-vine-auth-token"] ?? ""),
			});

			const Body = Frame(
				EncodeResponse(
					1,

					Buffer.from(JSON.stringify({ ok: true }), "utf8"),
				),
			);

			Stream.respond({
				":status": 200,

				"content-type": "application/grpc",

				"grpc-status": "0",
			});

			Stream.end(Body);
		});
	});

	await new Promise<void>((Resolve) =>
		Server.listen(0, "127.0.0.1", Resolve),
	);

	const Address = Server.address();

	if (!Address || typeof Address === "string") throw new Error("no port");

	try {
		SetEnvironment("LandRoute", "R3");

		SetEnvironment("VINE_AUTH_TOKEN", "test-token");

		SetEnvironment("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Address.port}`);

		SetEnvironment("MOUNTAIN_GRPC_HOST", undefined);

		SetEnvironment("MOUNTAIN_GRPC_PORT", undefined);

		const Relay = CreateRelay({ Address: `127.0.0.1:${Address.port}` });

		const Result = await Relay(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			["cmd"],

			ForwardRoute,
		);

		expect(Result).toEqual({ ok: true });

		expect(Requests).toHaveLength(1);

		expect(Requests[0]!.Path).toBe(
			"/Vine.CocoonService/ProcessMountainRequest",
		);

		expect(Requests[0]!.Token).toBe("test-token");
	} finally {
		ResetEnvironment();

		await new Promise<void>((Resolve) => Server.close(() => Resolve()));
	}
};
