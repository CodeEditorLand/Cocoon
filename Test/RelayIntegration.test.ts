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

const Saved = new Map<string, string | undefined>();

function SetEnv(Key: string, Value: string | undefined): void {
	if (!Saved.has(Key)) Saved.set(Key, process.env[Key]);

	if (Value === undefined) delete process.env[Key];
	else process.env[Key] = Value;
}

afterEach(() => {
	for (const [Key, Value] of Saved) {
		if (Value === undefined) delete process.env[Key];
		else process.env[Key] = Value;
	}

	Saved.clear();
});

const ClearEnv = () => {
	for (const Key of [
		"LandRoute",

		"LandProfile",

		"LandShell",

		"LandWorkbench",

		"LandExtensionHost",

		"LandTransport",

		"LandCompile",

		"VINE_AUTH_TOKEN",

		"LAND_MOUNTAIN_GRPC",

		"MOUNTAIN_GRPC_HOST",

		"MOUNTAIN_GRPC_PORT",

		"MOUNTAIN_ENABLE_TLS",

		"MOUNTAIN_TLS_CA",
	]) {
		SetEnv(Key, undefined);
	}
};

interface Captured {
	readonly Headers: http2.IncomingHttpHeaders;

	readonly Method: string;

	readonly Args: any[];

	readonly Path: string;
}

interface LiveServer {
	readonly Port: number;

	readonly Requests: Captured[];

	Close(): Promise<void>;
}

/** Explicit Mountain route fixture for transport tests (production MainThread rows are stock-owned). */
const MountainRoute = {
	Deferred: false,

	MountainForward: true,

	MountainReply: "RelayResult",

	Owner: "Mountain",

	RawRelay: false,

	Reason: "test: explicit Mountain route for Relay transport",

	Register: false,

	StockReply: "None",
} as const;

/** Starts a minimal real gRPC-over-HTTP/2 responder. */
async function StartServer(
	Token: string,

	Secure?: { Key: Buffer; Cert: Buffer },
): Promise<LiveServer> {
	const Relay = await import("../Source/Protocol/Relay.js");

	const Requests: Captured[] = [];

	const Handler = (
		Stream: http2.ServerHttp2Stream,

		Headers: http2.IncomingHttpHeaders,
	) => {
		const Chunks: Buffer[] = [];

		Stream.on("data", (Chunk: Buffer) => Chunks.push(Buffer.from(Chunk)));

		Stream.on("end", () => {
			const Message = Relay.Unframe(Buffer.concat(Chunks));

			if (Headers["x-vine-auth-token"] !== Token) {
				Stream.respond(
					{ ":status": 200, "content-type": "application/grpc" },

					{ waitForTrailers: true },
				);

				Stream.on("wantTrailers", () => {
					Stream.sendTrailers({
						"grpc-message": "invalid%20session%20token",

						"grpc-status": "16",
					});
				});

				Stream.end();

				return;
			}

			const Decoded = Relay.DecodeRequest(Message!);

			Requests.push({
				Args: JSON.parse(Decoded.Parameter.toString("utf8")),

				Headers,

				Method: Decoded.Method,

				Path: String(Headers[":path"]),
			});

			const Result = JSON.stringify({
				args: JSON.parse(Decoded.Parameter.toString("utf8")),

				method: Decoded.Method,

				path: String(Headers[":path"]),

				token: String(Headers["x-vine-auth-token"]),
			});

			Stream.respond(
				{ ":status": 200, "content-type": "application/grpc" },

				{ waitForTrailers: true },
			);

			Stream.on("wantTrailers", () => {
				Stream.sendTrailers({ "grpc-status": "0" });
			});

			Stream.end(
				Relay.Frame(
					Relay.EncodeResponse(
						Decoded.RequestIdentifier,

						Buffer.from(Result, "utf8"),
					),
				),
			);
		});
	};

	const Server = Secure
		? http2.createSecureServer({ cert: Secure.Cert, key: Secure.Key })
		: http2.createServer();

	Server.on("stream", Handler);

	await new Promise<void>((Resolve) =>
		Server.listen(0, "127.0.0.1", () => Resolve()),
	);

	const Address = Server.address() as any;

	return {
		Close: () =>
			new Promise<void>((Resolve) => {
				Server.close(() => Resolve());
			}),

		Port: Address.port,

		Requests,
	};
}

describe("Relay live HTTP/2 handshake", () => {
	it("Loopback routes R3/R5/R33 handshake against a live HTTP/2 gRPC server", async () => {
		ClearEnv();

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

			const Relay = await import("../Source/Protocol/Relay.js");

			for (const Entry of Routes) {
				ClearEnv();

				SetEnv("LandRoute", Entry.Route);

				for (const [Key, Value] of Object.entries(Entry.Dims)) {
					SetEnv(Key, Value);
				}

				SetEnv("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

				SetEnv("VINE_AUTH_TOKEN", "session-secret");

				const RawHook = Relay.CreateRelay({ Timeout: 10000 });

				const Hook = (
					Surface: string,
					Method: string,
					Arguments: any[],
				): Promise<unknown> =>
					RawHook(Surface, Method, Arguments, MountainRoute);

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

				SetEnv("VINE_AUTH_TOKEN", "wrong-token");

				await expect(
					Hook(
						"ExtHostRPC/MainThreadCommandsShape",

						"$executeCommand",

						[],
					),

					`${Entry.Route} wrong token`,
				).rejects.toThrow("Relay:Status:16:invalid session token");

				SetEnv("VINE_AUTH_TOKEN", undefined);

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
	}, 30000);

	it("Bridge route R24 handshakes over loopback with token", async () => {
		ClearEnv();

		const Server = await StartServer("session-secret");

		try {
			SetEnv("LandRoute", "R24");

			SetEnv("LandShell", "Tauri");

			SetEnv("LandWorkbench", "Static");

			SetEnv("LandExtensionHost", "CocoonNode");

			SetEnv("LandTransport", "TauriIPC");

			SetEnv("LandCompile", "Static,ExtensionHost");

			SetEnv("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

			SetEnv("VINE_AUTH_TOKEN", "session-secret");

			const Relay = await import("../Source/Protocol/Relay.js");

			await expect(
				Relay.CreateRelay({ Timeout: 10000 })(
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
				await Relay.CreateRelay({ Timeout: 10000 })(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					["land.bridge"],

					MountainRoute,
				),
			).toEqual({
				args: ["land.bridge"],

				method: "executeCommand",

				path: "/Vine.CocoonService/ProcessMountainRequest",

				token: "session-secret",
			});

			expect(Server.Requests).toHaveLength(1);

			await expect(
				Relay.CreateRelay({
					Address: "192.168.1.9:50051",

					Timeout: 2000,
				})(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					[],

					MountainRoute,
				),
			).rejects.toThrow("Relay:Address:non_loopback:192.168.1.9");

			expect(Server.Requests).toHaveLength(1);
		} finally {
			await Server.Close();
		}
	}, 30000);

	it("Remote route R12 handshakes over TLS with CA and token", async () => {
		ClearEnv();

		const Dir = fs.mkdtempSync(path.join(os.tmpdir(), "cocoon-relay-tls-"));

		const KeyPath = path.join(Dir, "server.key");

		const CertPath = path.join(Dir, "server.crt");

		execFileSync("openssl", [
			"req",

			"-x509",

			"-newkey",

			"rsa:2048",

			"-nodes",

			"-keyout",

			KeyPath,

			"-out",

			CertPath,

			"-days",

			"1",

			"-subj",

			"/CN=127.0.0.1",

			"-addext",

			"subjectAltName=IP:127.0.0.1",
		]);

		const Server = await StartServer("session-secret", {
			Cert: fs.readFileSync(CertPath),

			Key: fs.readFileSync(KeyPath),
		});

		try {
			SetEnv("LandRoute", "R12");

			SetEnv("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

			SetEnv("VINE_AUTH_TOKEN", "session-secret");

			SetEnv("MOUNTAIN_ENABLE_TLS", undefined);

			SetEnv("MOUNTAIN_TLS_CA", undefined);

			const RawHook = (
				await import("../Source/Protocol/Relay.js")
			).CreateRelay({
				Timeout: 10000,
			});

			const Hook = (
				Surface: string,
				Method: string,
				Arguments: any[],
			): Promise<unknown> =>
				RawHook(Surface, Method, Arguments, MountainRoute);

			await expect(
				Hook(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					[],
				),
			).rejects.toThrow("Relay:Policy:TLSRequired:R12");

			SetEnv("MOUNTAIN_ENABLE_TLS", "1");

			await expect(
				Hook(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					[],
				),
			).rejects.toThrow("Relay:Policy:CaMissing:R12");

			SetEnv("MOUNTAIN_TLS_CA", "/nonexistent/ca.pem");

			await expect(
				Hook(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					[],
				),
			).rejects.toThrow("Relay:Policy:CaUnreadable:/nonexistent/ca.pem");

			expect(Server.Requests).toHaveLength(0);

			SetEnv("MOUNTAIN_TLS_CA", CertPath);

			expect(
				await Hook(
					"ExtHostRPC/MainThreadCommandsShape",

					"$executeCommand",

					["remote.command"],
				),
			).toEqual({
				args: ["remote.command"],

				method: "executeCommand",

				path: "/Vine.CocoonService/ProcessMountainRequest",

				token: "session-secret",
			});

			expect(Server.Requests).toHaveLength(1);

			const Route = await import("../Source/Configuration/Route.js");

			expect(Route.AllowsPeer(Route.RemotePolicy, "10.0.0.5")).toBe(true);

			expect(Route.AllowsPeer(Route.LoopbackPolicy, "10.0.0.5")).toBe(
				false,
			);
		} finally {
			await Server.Close();

			fs.rmSync(Dir, { force: true, recursive: true });
		}
	}, 30000);

	it("Relay executeCommand/provideHover/provideCompletionItems stay within latency budget", async () => {
		ClearEnv();

		const Server = await StartServer("session-secret");

		try {
			SetEnv("LandRoute", "R3");

			SetEnv("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

			SetEnv("VINE_AUTH_TOKEN", "session-secret");

			const RawHook = (
				await import("../Source/Protocol/Relay.js")
			).CreateRelay({
				Timeout: 10000,
			});

			const Hook = (
				Surface: string,
				Method: string,
				Arguments: any[],
			): Promise<unknown> =>
				RawHook(Surface, Method, Arguments, MountainRoute);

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
	}, 30000);

	it("Disabled routes R1/R2/R4 refuse before socket", async () => {
		ClearEnv();

		const Server = await StartServer("session-secret");

		try {
			const Relay = await import("../Source/Protocol/Relay.js");

			for (const RouteName of ["R1", "R2", "R4"]) {
				ClearEnv();

				SetEnv("LandRoute", RouteName);

				SetEnv("LAND_MOUNTAIN_GRPC", `127.0.0.1:${Server.Port}`);

				SetEnv("VINE_AUTH_TOKEN", "session-secret");

				await expect(
					Relay.CreateRelay({ Timeout: 2000 })(
						"ExtHostRPC/MainThreadCommandsShape",

						"$executeCommand",

						[],

						MountainRoute,
					),

					RouteName,
				).rejects.toThrow(`Relay:Policy:Disabled:${RouteName}`);
			}

			expect(Server.Requests).toHaveLength(0);
		} finally {
			await Server.Close();
		}
	});
});
