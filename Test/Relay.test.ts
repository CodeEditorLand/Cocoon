/**
 * # Cocoon/Test/Relay.test.ts: Mountain/Vine Relay transport gate.
 *
 * @module Test/Relay
 *
 * ## Contract
 *
 * - `RelayAddress and RelayMethod map the transport contract`: `LAND_MOUNTAIN_GRPC`
 *   overrides the address, otherwise `MOUNTAIN_GRPC_HOST`/`MOUNTAIN_GRPC_PORT`
 *   default to `127.0.0.1:50051`; dialog methods map to
 *   `UserInterface.ShowOpenDialog`/`ShowSaveDialog`/`ShowInputBox`, other
 *   methods strip the leading `$`; a non-loopback address is refused before any
 *   socket opens.
 * - `GenericRequest/GenericResponse wire codec round-trips`: `EncodeRequest` +
 *   `Frame` + `Unframe` + `DecodeResponse` preserve request id, method,
 *   parameter, result and `RPCError {Code, Message, Data}` (including negative
 *   int32 codes); a compressed frame or truncated field is refused.
 * - `CreateRelay posts a gRPC generic request and resolves the JSON result`:
 *   with `node:http2` mocked, `CreateRelay()` opens `http://127.0.0.1:50051`
 *   with `:path /Vine.CocoonService/ProcessMountainRequest`, `content-type:
 *   application/grpc`, `te: trailers` and `x-vine-auth-token` from
 *   `VINE_AUTH_TOKEN`, sends the framed `GenericRequest` (mapped method +
 *   JSON arguments) and resolves the parsed `Result` JSON.
 * - `CreateRelay rejects explicit failures`: a Mountain `RPCError` frame
 *   (`Relay:Remote:<code>:<message>`), a non-zero `grpc-status` trailer
 *   (`Relay:Status:<status>:<message>`), a session error
 *   (`Relay:Connect:<message>`) and a timeout (`Relay:Timeout:...`) reject
 *   rather than resolving a silent success.
 * - `MUST` restore `process.env` and module registry after every test.
 *
 * ## Limits
 *
 * - The HTTP/2 session is mocked; no live Mountain gRPC server is contacted.
 * - TLS (`MOUNTAIN_ENABLE_TLS`) is not exercised here.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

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

	vi.resetModules();

	vi.doUnmock("node:http2");
});

describe("Relay transport", () => {
	it("RelayAddress and RelayMethod map the transport contract", async () => {
		SetEnv("LAND_MOUNTAIN_GRPC", undefined);

		SetEnv("MOUNTAIN_GRPC_HOST", undefined);

		SetEnv("MOUNTAIN_GRPC_PORT", undefined);

		const Relay = await import("../Source/Protocol/Relay.js");

		expect(Relay.RelayAddress()).toBe("127.0.0.1:50051");

		SetEnv("MOUNTAIN_GRPC_PORT", "51051");

		expect(Relay.RelayAddress()).toBe("127.0.0.1:51051");

		SetEnv("LAND_MOUNTAIN_GRPC", "http://127.0.0.1:52052/");

		expect(Relay.RelayAddress()).toBe("127.0.0.1:52052");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadDiaglogsShape",

				"$showOpenDialog",
			),
		).toBe("UserInterface.ShowOpenDialog");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadDiaglogsShape",

				"$showSaveDialog",
			),
		).toBe("UserInterface.ShowSaveDialog");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadQuickOpenShape",

				"$showInputBox",
			),
		).toBe("UserInterface.ShowInputBox");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",
			),
		).toBe("executeCommand");

		expect(
			Relay.RelayMethod("ExtHostRPC/MainThreadWindowShape", "plain"),
		).toBe("plain");
	});

	it("GenericRequest/GenericResponse wire codec round-trips", async () => {
		const Relay = await import("../Source/Protocol/Relay.js");

		const Parameter = Buffer.from('[{"title":"x"}]', "utf8");

		const Request = Relay.DecodeRequest(
			Relay.EncodeRequest(7, "executeCommand", Parameter),
		);

		expect(Request.RequestIdentifier).toBe(7);

		expect(Request.Method).toBe("executeCommand");

		expect(Request.Parameter.toString("utf8")).toBe('[{"title":"x"}]');

		const Success = Relay.DecodeResponse(
			Relay.EncodeResponse(9, Buffer.from('{"ok":true}', "utf8")),
		);

		expect(Success.RequestIdentifier).toBe(9);

		expect(Success.Result.toString("utf8")).toBe('{"ok":true}');

		expect(Success.Error).toBeUndefined();

		const Failure = Relay.DecodeResponse(
			Relay.EncodeResponse(11, Buffer.alloc(0), {
				Code: -32601,

				Message: "Method 'x' not found",
			}),
		);

		expect(Failure.Error?.Code).toBe(-32601);

		expect(Failure.Error?.Message).toBe("Method 'x' not found");

		const Framed = Relay.Frame(Buffer.from("hello", "utf8"));

		expect(Relay.Unframe(Framed)?.toString("utf8")).toBe("hello");

		expect(Relay.Unframe(Buffer.from([1, 0, 0]))).toBeUndefined();

		const Compressed = Buffer.from(Framed);

		Compressed[0] = 1;

		expect(() => Relay.Unframe(Compressed)).toThrow(
			"Relay:Frame:compressed_unsupported",
		);
	});

	it("CreateRelay posts a gRPC generic request and resolves the JSON result", async () => {
		const Captured: any = { Requests: [] };

		const FakeSession = (Url: string) => {
			const Listeners: Record<string, (Value: any) => void> = {};

			const Client = {
				close: () => {},

				destroy: () => {},

				on: (Event: string, Fn: (Value: any) => void) => {
					Listeners[Event] = Fn;
				},

				request: (Headers: Record<string, string>) => {
					const Stream: any = {
						Listeners: {} as Record<string, (Value: any) => void>,

						end: (Body: Buffer) => {
							Captured.Requests.push({ Body, Headers, Url });

							const Message = Fake_Message(Headers, Body);

							queueMicrotask(() => {
								Stream.Listeners["response"]?.({
									"content-type": "application/grpc",
								});

								Stream.Listeners["data"]?.(Message);

								Stream.Listeners["trailers"]?.({
									"grpc-status": "0",
								});

								Stream.Listeners["end"]?.();
							});
						},

						on: (Event: string, Fn: (Value: any) => void) => {
							Stream.Listeners[Event] = Fn;
						},
					};

					return Stream;
				},
			};

			return Client;
		};

		const Fake_Message = (
			Headers: Record<string, string>,

			Body: Buffer,
		) => {
			const Frame = Relay_Module.Frame(
				Relay_Module.EncodeResponse(
					1,

					Buffer.from(
						JSON.stringify({ echo: Headers[":path"] }),

						"utf8",
					),
				),
			);

			expect(Body.length).toBeGreaterThan(5);

			return Frame;
		};

		let Relay_Module: any;

		vi.doMock("node:http2", () => ({
			connect: (Url: string) => {
				Captured.Url = Url;

				return FakeSession(Url);
			},
		}));

		vi.resetModules();

		SetEnv("LAND_MOUNTAIN_GRPC", undefined);

		SetEnv("MOUNTAIN_GRPC_PORT", undefined);

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		Relay_Module = await import("../Source/Protocol/Relay.js");

		const Hook = Relay_Module.CreateRelay({ Timeout: 1000 });

		const Result = await Hook(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			["workbench.action.files.save"],
		);

		expect(Result).toEqual({
			echo: "/Vine.CocoonService/ProcessMountainRequest",
		});

		expect(Captured.Url).toBe("http://127.0.0.1:50051");

		expect(Captured.Requests).toHaveLength(1);

		const Sent = Captured.Requests[0];

		expect(Sent.Headers[":method"]).toBe("POST");

		expect(Sent.Headers[":path"]).toBe(
			"/Vine.CocoonService/ProcessMountainRequest",
		);

		expect(Sent.Headers["content-type"]).toBe("application/grpc");

		expect(Sent.Headers["te"]).toBe("trailers");

		expect(Sent.Headers["x-vine-auth-token"]).toBe("session-secret");

		const Message = Relay_Module.Unframe(Sent.Body);

		expect(Message).toBeDefined();

		const Decoded = Relay_Module.DecodeRequest(Message!);

		expect(Decoded.RequestIdentifier).toBe(1);

		expect(Decoded.Method).toBe("executeCommand");

		expect(JSON.parse(Decoded.Parameter.toString("utf8"))).toEqual([
			"workbench.action.files.save",
		]);
	});

	it("CreateRelay rejects explicit failures", async () => {
		vi.resetModules();

		SetEnv("LAND_MOUNTAIN_GRPC", "127.0.0.1:50051");

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		SetEnv("LandRoute", undefined);

		SetEnv("MOUNTAIN_ENABLE_TLS", undefined);

		const Relay = await import("../Source/Protocol/Relay.js");

		await expect(
			Relay.CreateRelay({ Address: "10.0.0.5:50051" })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Address:non_loopback:10.0.0.5");

		const Mount = (
			Mode: "error" | "status" | "connect" | "timeout",

			Handler?: (Stream: any) => void,
		) => {
			vi.doMock("node:http2", () => ({
				connect: () => {
					const Client = {
						close: () => {},

						destroy: () => {},

						on: (Event: string, Fn: (Value: any) => void) => {
							if (Mode === "connect" && Event === "error") {
								queueMicrotask(() =>
									Fn(new Error("ECONNREFUSED")),
								);
							}
						},

						request: () => {
							const Stream: any = {
								Listeners: {} as Record<
									string,
									(Value: any) => void
								>,

								end: () => {
									Handler?.(Stream);
								},

								on: (
									Event: string,

									Fn: (Value: any) => void,
								) => {
									Stream.Listeners[Event] = Fn;
								},
							};

							return Stream;
						},
					};

					return Client;
				},
			}));
		};

		Mount("error", (Stream) => {
			queueMicrotask(() => {
				Stream.Listeners["data"]?.(
					Relay.Frame(
						Relay.EncodeResponse(1, Buffer.alloc(0), {
							Code: -32601,

							Message: "Method 'x' not found",
						}),
					),
				);

				Stream.Listeners["trailers"]?.({ "grpc-status": "0" });

				Stream.Listeners["end"]?.();
			});
		});

		vi.resetModules();

		const ErrorModule = await import("../Source/Protocol/Relay.js");

		await expect(
			ErrorModule.CreateRelay({ Timeout: 1000 })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$registerCommand",

				[],
			),
		).rejects.toThrow("Relay:Remote:-32601:Method 'x' not found");

		vi.doUnmock("node:http2");

		Mount("status", (Stream) => {
			queueMicrotask(() => {
				Stream.Listeners["trailers"]?.({
					"grpc-message": "invalid%20session%20token",

					"grpc-status": "16",
				});

				Stream.Listeners["end"]?.();
			});
		});

		vi.resetModules();

		const StatusModule = await import("../Source/Protocol/Relay.js");

		await expect(
			StatusModule.CreateRelay({ Timeout: 1000 })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Status:16:invalid session token");

		vi.doUnmock("node:http2");

		Mount("connect");

		vi.resetModules();

		const ConnectModule = await import("../Source/Protocol/Relay.js");

		await expect(
			ConnectModule.CreateRelay({ Timeout: 1000 })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Connect:ECONNREFUSED");

		vi.doUnmock("node:http2");

		Mount("timeout");

		vi.resetModules();

		const TimeoutModule = await import("../Source/Protocol/Relay.js");

		await expect(
			TimeoutModule.CreateRelay({ Timeout: 20 })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow(
			"Relay:Timeout:ExtHostRPC/MainThreadCommandsShape/$executeCommand:20ms",
		);
	});

	it("route policy table mirrors Vine and infers dimensions", async () => {
		const Route = await import("../Source/Configuration/Route.js");

		const Names = Route.RoutePolicies.map(
			([Name]: readonly [string, any]) => Name,
		);

		for (const Expected of [
			"R1",

			"R2",

			"R3",

			"R4",

			"R12",

			"R20",

			"R24",

			"R24-NodeBridge",

			"R24-RustParent",

			"R28",

			"R38",

			"R43",

			"Server",

			"Static",

			"Sidecar",

			"IPC",

			"Remote",

			"NodeBridge",

			"Headless",

			"Minimal",

			"Worker",

			"GroveWasm",

			"InProcess",
		]) {
			expect(Names, Expected).toContain(Expected);
		}

		expect(new Set(Names).size).toBe(Names.length);

		expect(Route.PolicyByName("R1")?.Transport).toBe("Disabled");

		expect(Route.PolicyByName("R3")?.Transport).toBe("Loopback");

		expect(Route.PolicyByName("R12")?.Transport).toBe("Remote");

		expect(Route.PolicyByName("R12")?.Tls).toBe("Required");

		expect(Route.PolicyByName("R24")?.Transport).toBe("Bridge");

		expect(Route.PolicyByName("R24-RustParent")?.Transport).toBe(
			"Loopback",
		);

		expect(Route.PolicyByName("Sidecar")?.Transport).toBe("Loopback");

		expect(Route.PolicyByName("Remote")?.Tls).toBe("Required");

		expect(Route.PolicyByName("MissingRoute")).toBeUndefined();

		SetEnv("LandRoute", undefined);

		SetEnv("LandShell", undefined);

		SetEnv("LandWorkbench", undefined);

		SetEnv("LandExtensionHost", undefined);

		SetEnv("LandTransport", undefined);

		SetEnv("LandCompile", undefined);

		const DefaultRecord = Route.RouteFromEnv();

		expect(DefaultRecord).toEqual({
			Compile: ["Static", "ExtensionHost"],

			ExtensionHost: "CocoonNode",

			Route: "Sidecar",

			Shell: "Tauri",

			Transport: "TauriIPC",

			Workbench: "Static",
		});

		expect(Route.PolicyOf(DefaultRecord).Transport).toBe("Loopback");

		SetEnv("LandRoute", "Custom");

		SetEnv("LandWorkbench", "Server");

		expect(Route.PolicyFromEnv().Transport).toBe("Disabled");

		SetEnv("LandWorkbench", "Static");

		SetEnv("LandExtensionHost", "None");

		expect(Route.PolicyFromEnv().Transport).toBe("Disabled");

		SetEnv("LandExtensionHost", "CocoonNode");

		SetEnv("LandWorkbench", "RemoteWeb");

		expect(Route.PolicyFromEnv().Transport).toBe("Remote");

		SetEnv("LandWorkbench", "Static");

		SetEnv("LandTransport", "Bridge");

		expect(Route.PolicyFromEnv().Transport).toBe("Bridge");

		SetEnv("LandTransport", "TauriIPC");

		expect(Route.PolicyFromEnv().Transport).toBe("Loopback");

		SetEnv("LandCompile", "Static, ExtensionHost , IPC");

		expect(Route.RouteFromEnv().Compile).toEqual([
			"Static",

			"ExtensionHost",

			"IPC",
		]);
	});

	it("Loopback and Bridge policies refuse non-loopback and missing token before socket", async () => {
		const Connect = vi.fn();

		vi.doMock("node:http2", () => ({ connect: Connect }));

		vi.resetModules();

		SetEnv("LandRoute", "R3");

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		SetEnv("MOUNTAIN_ENABLE_TLS", undefined);

		const Loopback = await import("../Source/Protocol/Relay.js");

		await expect(
			Loopback.CreateRelay({ Address: "10.0.0.5:50051" })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Address:non_loopback:10.0.0.5");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("VINE_AUTH_TOKEN", undefined);

		await expect(
			Loopback.CreateRelay({ Address: "127.0.0.1:50051" })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:Token:missing:R3");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("LandRoute", "R24");

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		await expect(
			Loopback.CreateRelay({ Address: "192.168.1.9:50051" })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Address:non_loopback:192.168.1.9");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("VINE_AUTH_TOKEN", undefined);

		await expect(
			Loopback.CreateRelay({ Address: "127.0.0.1:50051" })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:Token:missing:R24");

		expect(Connect).not.toHaveBeenCalled();
	});

	it("Disabled policy refuses before socket", async () => {
		const Connect = vi.fn();

		vi.doMock("node:http2", () => ({ connect: Connect }));

		vi.resetModules();

		SetEnv("LandRoute", "R1");

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		const Relay = await import("../Source/Protocol/Relay.js");

		await expect(
			Relay.CreateRelay({ Address: "127.0.0.1:50051" })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:Disabled:R1");

		expect(Connect).not.toHaveBeenCalled();
	});

	it("Bridge policy connects over loopback with token", async () => {
		const Captured: any = {};

		vi.doMock("node:http2", () => ({
			connect: (Url: string) => {
				Captured.Url = Url;

				return {
					close: () => {},

					destroy: () => {},

					on: () => {},

					request: (Headers: Record<string, string>) => {
						Captured.Headers = Headers;

						const Listeners: Record<string, (Value?: any) => void> =
							{};

						return {
							end: () => {
								queueMicrotask(() => {
									Listeners["response"]?.({
										"content-type": "application/grpc",
									});

									Listeners["data"]?.(
										Bridge_Module.Frame(
											Bridge_Module.EncodeResponse(
												1,

												Buffer.from(
													'{"bridge":true}',

													"utf8",
												),
											),
										),
									);

									Listeners["trailers"]?.({
										"grpc-status": "0",
									});

									Listeners["end"]?.();
								});
							},

							on: (Event: string, Fn: (Value: any) => void) => {
								Listeners[Event] = Fn;
							},
						};
					},
				};
			},
		}));

		let Bridge_Module: any;

		vi.resetModules();

		SetEnv("LandRoute", "R24");

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		SetEnv("LAND_MOUNTAIN_GRPC", undefined);

		SetEnv("MOUNTAIN_GRPC_PORT", undefined);

		SetEnv("MOUNTAIN_ENABLE_TLS", undefined);

		Bridge_Module = await import("../Source/Protocol/Relay.js");

		const Result = await Bridge_Module.CreateRelay({ Timeout: 1000 })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],
		);

		expect(Result).toEqual({ bridge: true });

		expect(Captured.Url).toBe("http://127.0.0.1:50051");

		expect(Captured.Headers["x-vine-auth-token"]).toBe("session-secret");
	});

	it("Remote policy requires TLS, CA and token and allows non-loopback", async () => {
		const Connect = vi.fn();

		vi.doMock("node:http2", () => ({ connect: Connect }));

		vi.resetModules();

		SetEnv("LandRoute", "R12");

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		SetEnv("LAND_MOUNTAIN_GRPC", "10.0.0.5:50051");

		SetEnv("MOUNTAIN_ENABLE_TLS", undefined);

		SetEnv("MOUNTAIN_TLS_CA", undefined);

		const Relay = await import("../Source/Protocol/Relay.js");

		await expect(
			Relay.CreateRelay()(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:TlsRequired:R12");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("MOUNTAIN_ENABLE_TLS", "1");

		await expect(
			Relay.CreateRelay()(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:CaMissing:R12");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("MOUNTAIN_TLS_CA", "/nonexistent/ca.pem");

		await expect(
			Relay.CreateRelay()(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:CaUnreadable:/nonexistent/ca.pem");

		expect(Connect).not.toHaveBeenCalled();

		const Temp = await import("node:fs/promises");

		const Os = await import("node:os");

		const Path = await import("node:path");

		const Dir = await Temp.mkdtemp(
			Path.join(Os.tmpdir(), "cocoon-relay-ca-"),
		);

		const CaFile = Path.join(Dir, "ca.pem");

		await Temp.writeFile(CaFile, "-----BEGIN CERTIFICATE-----\n", "utf8");

		SetEnv("MOUNTAIN_TLS_CA", CaFile);

		SetEnv("VINE_AUTH_TOKEN", undefined);

		await expect(
			Relay.CreateRelay()(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],
			),
		).rejects.toThrow("Relay:Policy:Token:missing:R12");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		const Options: any = {};

		vi.doMock("node:http2", () => ({
			connect: (Url: string, ConnectOptions: any) => {
				Options.Url = Url;

				Options.Connect = ConnectOptions;

				return {
					close: () => {},

					destroy: () => {},

					on: () => {},

					request: () => {
						const Listeners: Record<string, (Value?: any) => void> =
							{};

						return {
							end: () => {
								queueMicrotask(() => {
									Listeners["response"]?.({
										"content-type": "application/grpc",
									});

									Listeners["data"]?.(
										Remote_Module.Frame(
											Remote_Module.EncodeResponse(
												1,

												Buffer.from(
													'{"remote":true}',

													"utf8",
												),
											),
										),
									);

									Listeners["trailers"]?.({
										"grpc-status": "0",
									});

									Listeners["end"]?.();
								});
							},

							on: (Event: string, Fn: (Value: any) => void) => {
								Listeners[Event] = Fn;
							},
						};
					},
				};
			},
		}));

		vi.resetModules();

		const Remote_Module = await import("../Source/Protocol/Relay.js");

		const Result = await Remote_Module.CreateRelay({ Timeout: 1000 })(
			"ExtHostRPC/MainThreadCommandsShape",

			"$executeCommand",

			[],
		);

		expect(Result).toEqual({ remote: true });

		expect(Options.Url).toBe("https://10.0.0.5:50051");

		expect(Options.Connect.rejectUnauthorized).toBe(true);

		expect(Buffer.isBuffer(Options.Connect.ca)).toBe(true);

		await Temp.rm(Dir, { force: true, recursive: true });
	});
});
