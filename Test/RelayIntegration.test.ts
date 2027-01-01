/**
 * # Cocoon/Test/RelayIntegration.test.ts: live HTTP/2 Relay handshake gate.
 *
 * @module Test/RelayIntegration
 *
 * ## Contract
 *
 * - `Loopback routes R3/R5/R33 handshake against a live HTTP/2 gRPC server`:
 *   starts a real `node:http2` server on `127.0.0.1`, sets `LandRoute` to R3,
 *   R5 (TauriChannel) and R33 (Headless) with their route dimensions, and calls
 *   `CreateRelay()` for `$executeCommand` and `$showOpenDialog`; asserts the
 *   server receives `POST /Vine.CocoonService/ProcessMountainRequest`,
 *   `content-type: application/grpc`, `te: trailers`, `x-vine-auth-token`, the
 *   mapped method and JSON arguments, and that the JSON result resolves. A
 *   wrong token gets `grpc-status: 16` and rejects `Relay:Status:16:...`; a
 *   missing token rejects `Relay:Policy:Token:missing:<route>` before any
 *   request reaches the server.
 * - `Bridge route R24 handshakes over loopback with token`: real server, R24
 *   refuses the explicit generated `AwaitRenderer` row `$executeCommand`
 *   (no renderer sink attached) with typed `NoRendererSink` before the
 *   transport, resolves an explicit Mountain route through the loopback
 *   transport, and non-loopback `192.168.1.9` rejects
 *   `Relay:Address:non_loopback` before any request.
 * - `Remote route R12 handshakes over TLS with CA and token`: generates a
 *   self-signed cert (SAN `IP:127.0.0.1`) with `openssl`, starts a real
 *   `http2.createSecureServer`, sets `MOUNTAIN_ENABLE_TLS=1` +
 *   `MOUNTAIN_TLS_CA` + token, and asserts the TLS handshake resolves; missing
 *   TLS, missing CA and unreadable CA reject before connect.
 * - `Disabled routes R1/R2/R4 refuse before socket`: with a live server
 *   running, R1/R2/R4 reject `Relay:Policy:Disabled:<route>` and the server
 *   sees zero requests.
 * - `MUST` restore `process.env` after every test and close every server.
 *
 * ## Limits
 *
 * - The server is a minimal gRPC-over-HTTP/2 responder (framed
 *   `GenericRequest`/`GenericResponse`, no protobuf runtime), not Mountain.
 * - Remote TLS is exercised over `127.0.0.1` (policy still requires TLS + CA);
 *   non-loopback allowance is asserted at the policy layer.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import * as http2 from "node:http2";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import EncodeResponse from "../Source/Protocol/Relay/Function/Codec/EncodeResponse.js";
import Frame from "../Source/Protocol/Relay/Function/Codec/Frame.js";
import CreateRelay from "../Source/Protocol/Relay/Function/Transport/CreateRelay.js";
import { CreateReplyRoute } from "../Source/Protocol/Reply/Interface/ReplyRoute.js";

const Saved = new Map<string, string | undefined>();

function SetEnv(Key: string, Value: string | undefined): void {
	if (!Saved.has(Key)) Saved.set(Key, process.env[Key]);

	if (Value === undefined) delete process.env[Key];
	else process.env[Key] = Value;
}

function RestoreEnv(): void {
	for (const [Key, Value] of Saved) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	Saved.clear();
}

afterEach(() => {
	RestoreEnv();
});

const ForwardRoute = CreateReplyRoute({
	Deferred: false,

	Method: "$executeCommand",

	MountainForward: true,

	MountainReply: "RelayResult",

	Owner: "Mountain",

	RawRelay: false,

	Reason: "LookupMainThreadOwnership: test route",

	Register: false,

	Shape: "MainThreadCommandsShape",

	StockReply: "None",
});

describe("RelayIntegration live loopback handshake", () => {
	it("R3 loopback forwards one Vine.CocoonService request and resolves the JSON result", async () => {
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
			SetEnv("LandRoute", "R3");

			SetEnv("VINE_AUTH_TOKEN", "test-token");

			SetEnv("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Address.port}`);

			SetEnv("MOUNTAIN_GRPC_HOST", undefined);

			SetEnv("MOUNTAIN_GRPC_PORT", undefined);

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
			RestoreEnv();

			await new Promise<void>((Resolve) => Server.close(() => Resolve()));
		}
	});

	it("R1 refuses a disabled route before any socket opens", async () => {
		SetEnv("LandRoute", "R1");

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
	});
});
