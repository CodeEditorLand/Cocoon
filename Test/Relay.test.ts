/**
 * # Cocoon/Test/Relay.test.ts: Mountain/Vine Relay transport gate.
 *
 * @module Test/Relay
 *
 * ## Contract
 *
 * - `RelayAddress and RelayMethod map the transport contract`: `LAND_MOUNTAIN_GRPC`
 *   overrides the address, otherwise `MOUNTAIN_GRPC_HOST`/`MOUNTAIN_GRPC_PORT`
 *   default to `127.0.0.1:50051`; the shape-aware table maps dialogs to
 *   `UserInterface.Show*`, file system to `fs.*`, commands to
 *   `executeCommand`/`registerCommand`/`unregisterCommand`/`getCommands`,
 *   terminal to `$terminal:*`/`Terminal.*`, tree views to `$tree:*`/`tree.*`,
 *   webviews to `$webview:*`/`webview.*`, SCM/QuickDiff to `$scm:*`, status
 *   bar entries to the stripped method name (`$setEntry` -> `setEntry`),
 *   output to `output.*`, workspace to
 *   `Workspace.*`/`saveAll`/`findFiles`/`findTextInFiles`, and configuration
 *   to `Configuration.Update`; ambiguous names fall back to
 *   `<Shape>.<name>`, and other methods strip the leading `$`.
 *   `RelayParameters` normalizes positional ext-host arguments into Mountain
 *   object payloads (`$readFile`/`$stat`/`$readdir`/`$mkdir`/`$delete` ->
 *   `{path, uri}`, `$writeFile` -> `{content, path, uri}`, `$rename`/`$copy`
 *   -> `{from, to}`, `$registerCommand` -> `{id}`,
 *   `$unregisterCommand` -> `{commandId, id}`, `$getCommands` -> `{}`,
 *   `$showMessage` -> `{severity, message, options, commands}`,
 *   `$showTextDocument`/`$tryShowTextDocument` -> `{uri, options, viewColumn,
 *   preserveFocus, position?, selection?, pinned?}` (0-based `position` mapped
 *   to the 1-based `viewColumn`, `-2` kept as `Beside`, active as `null`),
 *   `$startFileSearch` -> `{include, folder, exclude, maxResults}`,
 *   `$startTextSearch` -> `{pattern, folder, options}`, `$saveAll` ->
 *   `{includeUntitled}`), while dialogs and `$executeCommand` keep the
 *   positional array; a non-loopback address is refused before any socket
 *   opens.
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
 * - `CreateRelay maps showTextDocument replies to the ext-host editor id`:
 *   a registered `RegisterShowTextDocumentResolver` turns the URI reply into
 *   `land-editor-<n>`; a `{success:false}` reply resolves `undefined`.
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
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadWorkspaceShape",

				"$saveAll",
			),
		).toBe("saveAll");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadMessageServiceShape",

				"$showMessage",
			),
		).toBe("showMessage");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadTextEditorsShape",

				"$tryShowTextDocument",
			),
		).toBe("showTextDocument");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadWorkspaceShape",

				"$startFileSearch",
			),
		).toBe("findFiles");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadWorkspaceShape",

				"$startTextSearch",
			),
		).toBe("findTextInFiles");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadSCMShape",

				"$registerSourceControl",
			),
		).toBe("$scm:registerSourceControl");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadQuickDiffShape",

				"$registerQuickDiffProvider",
			),
		).toBe("$scm:registerQuickDiffProvider");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadTerminalServiceShape",

				"$createTerminal",
			),
		).toBe("$terminal:create");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadTerminalServiceShape",

				"$show",
			),
		).toBe("Terminal.Show");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadTreeViewsShape",

				"$registerTreeViewDataProvider",
			),
		).toBe("$tree:register");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadTreeViewsShape",

				"$reveal",
			),
		).toBe("tree.reveal");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadWebviewsShape",

				"$postMessage",
			),
		).toBe("webview.postMessage");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadWebviewViewsShape",

				"$registerWebviewViewProvider",
			),
		).toBe("webview.registerView");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadStatusBarShape",

				"$setEntry",
			),
		).toBe("setEntry");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadOutputServiceShape",

				"$register",
			),
		).toBe("output.create");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadFileSystemShape",

				"$readFile",
			),
		).toBe("fs.readFile");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadWorkspaceShape",

				"$save",
			),
		).toBe("Workspace.Save");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadConfigurationShape",

				"$updateConfigurationOption",
			),
		).toBe("Configuration.Update");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadQuickOpenShape",

				"$show",
			),
		).toBe("MainThreadQuickOpenShape.show");

		expect(
			Relay.RelayMethod(
				"ExtHostRPC/MainThreadDiagnosticsShape",

				"$clear",
			),
		).toBe("MainThreadDiagnosticsShape.clear");

		expect(
			Relay.RelayMethod("ExtHostRPC/MainThreadWindowShape", "plain"),
		).toBe("plain");
	});

	it("RelayParameters normalizes positional arguments for Mountain", async () => {
		const Relay = await import("../Source/Protocol/Relay.js");

		expect(Relay.RelayParameters("$readFile", ["file:///a"])).toEqual({
			path: "file:///a",

			uri: "file:///a",
		});

		expect(
			Relay.RelayParameters("$writeFile", ["file:///a", [1, 2]]),
		).toEqual({
			content: [1, 2],

			path: "file:///a",

			uri: "file:///a",
		});

		expect(Relay.RelayParameters("$stat", ["file:///a"])).toEqual({
			path: "file:///a",

			uri: "file:///a",
		});

		expect(Relay.RelayParameters("$readdir", ["file:///a"])).toEqual({
			path: "file:///a",

			uri: "file:///a",
		});

		expect(Relay.RelayParameters("$mkdir", ["file:///a"])).toEqual({
			path: "file:///a",

			uri: "file:///a",
		});

		expect(Relay.RelayParameters("$delete", ["file:///a"])).toEqual({
			path: "file:///a",

			uri: "file:///a",
		});

		expect(
			Relay.RelayParameters("$rename", ["file:///a", "file:///b"]),
		).toEqual({ from: "file:///a", to: "file:///b" });

		expect(
			Relay.RelayParameters("$copy", ["file:///a", "file:///b"]),
		).toEqual({
			from: "file:///a",
			to: "file:///b",
		});

		expect(Relay.RelayParameters("$registerCommand", ["land.x"])).toEqual({
			id: "land.x",
		});

		expect(Relay.RelayParameters("$unregisterCommand", ["land.x"])).toEqual(
			{
				commandId: "land.x",

				id: "land.x",
			},
		);

		expect(Relay.RelayParameters("$getCommands", [])).toEqual({});

		expect(
			Relay.RelayParameters("$showMessage", [
				2,

				"hello",

				{ modal: true },

				["land.a"],
			]),
		).toEqual({
			commands: ["land.a"],

			message: "hello",

			options: { modal: true },

			severity: 2,
		});

		expect(
			Relay.RelayParameters("$tryShowTextDocument", [
				"file:///a",

				{ preserveFocus: true, viewColumn: 2 },
			]),
		).toEqual({
			options: { preserveFocus: true, viewColumn: 2 },

			preserveFocus: true,

			uri: "file:///a",

			viewColumn: 2,
		});

		expect(
			Relay.RelayParameters("$showTextDocument", [
				"file:///a",

				{
					pinned: true,

					position: 0,

					selection: { end: 2, start: 1 },
				},
			]),
		).toEqual({
			options: {
				pinned: true,

				position: 0,

				selection: { end: 2, start: 1 },
			},

			pinned: true,

			position: 0,

			preserveFocus: false,

			selection: { end: 2, start: 1 },

			uri: "file:///a",

			viewColumn: 1,
		});

		expect(
			Relay.RelayParameters("$showTextDocument", [
				"file:///b",

				{ position: 1 },
			]),
		).toEqual({
			options: { position: 1 },

			position: 1,

			preserveFocus: false,

			uri: "file:///b",

			viewColumn: 2,
		});

		expect(
			Relay.RelayParameters("$showTextDocument", [
				"file:///c",

				{ position: -2 },
			]),
		).toEqual({
			options: { position: -2 },

			position: -2,

			preserveFocus: false,

			uri: "file:///c",

			viewColumn: -2,
		});

		expect(
			Relay.RelayParameters("$showTextDocument", [
				"file:///d",

				{ position: -1 },
			]),
		).toEqual({
			options: { position: -1 },

			position: -1,

			preserveFocus: false,

			uri: "file:///d",

			viewColumn: null,
		});

		expect(
			Relay.RelayParameters("$showTextDocument", [
				"file:///e",

				{ position: 2 },

				true,
			]),
		).toEqual({
			options: { position: 2 },

			position: 2,

			preserveFocus: true,

			uri: "file:///e",

			viewColumn: 3,
		});

		expect(
			Relay.RelayParameters("$startFileSearch", [
				"**/*.ts",

				null,

				"**/node_modules/**",

				10,
			]),
		).toEqual({
			exclude: "**/node_modules/**",

			folder: null,

			include: "**/*.ts",

			maxResults: 10,
		});

		expect(
			Relay.RelayParameters("$startTextSearch", [
				{ pattern: "x" },

				null,

				{ isRegExp: false },
			]),
		).toEqual({
			folder: null,

			options: { isRegExp: false },

			pattern: { pattern: "x" },
		});

		expect(Relay.RelayParameters("$saveAll", [true])).toEqual({
			includeUntitled: true,
		});

		expect(
			Relay.RelayParameters("$showOpenDialog", [{ title: "open" }]),
		).toEqual([{ title: "open" }]);

		expect(
			Relay.RelayParameters("$executeCommand", ["id", ["arg"]]),
		).toEqual(["id", ["arg"]]);

		expect(
			Relay.RelayParameters("$registerSourceControl", ["id", "label"]),
		).toEqual(["id", "label"]);
	});

	it("GenericRequest/GenericResponse wire codec round-trips", async () => {
		const Relay = await import("../Source/Protocol/Relay.js");

		const Request = Relay.DecodeRequest(
			Relay.EncodeRequest(
				7,

				"executeCommand",

				Buffer.from('[{"title":"x"}]', "utf8"),
			),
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

		const FakeSession = (URL: string) => {
			const Listeners: Record<string, (Value: any) => void> = {};

			return {
				close: () => {},

				destroy: () => {},

				on: (Event: string, Fn: (Value: any) => void) => {
					Listeners[Event] = Fn;
				},

				request: (Headers: Record<string, string>) => {
					const Stream: any = {
						Listeners: {} as Record<string, (Value: any) => void>,

						end: (Body: Buffer) => {
							Captured.Requests.push({ Body, Headers, URL });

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
			connect: (URL: string) => {
				Captured.URL = URL;

				return FakeSession(URL);
			},
		}));

		vi.resetModules();

		SetEnv("LAND_MOUNTAIN_GRPC", undefined);

		SetEnv("MOUNTAIN_GRPC_PORT", undefined);

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		Relay_Module = await import("../Source/Protocol/Relay.js");

		expect(
			await Relay_Module.CreateRelay({ Timeout: 1000 })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				["workbench.action.files.save"],

				MountainRoute,
			),
		).toEqual({
			echo: "/Vine.CocoonService/ProcessMountainRequest",
		});

		expect(Captured.URL).toBe("http://127.0.0.1:50051");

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

	it("CreateRelay maps showTextDocument replies to the ext-host editor id", async () => {
		let Relay_Module: any;

		const MountReply = (Value: unknown) => {
			vi.doMock("node:http2", () => ({
				connect: () => {
					return {
						close: () => {},

						destroy: () => {},

						on: () => {},

						request: () => {
							const Listeners: Record<
								string,
								(Value?: any) => void
							> = {};

							return {
								end: () => {
									queueMicrotask(() => {
										Listeners["response"]?.({
											"content-type": "application/grpc",
										});

										Listeners["data"]?.(
											Relay_Module.Frame(
												Relay_Module.EncodeResponse(
													1,

													Buffer.from(
														JSON.stringify(Value),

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

								on: (
									Event: string,

									Fn: (Value?: any) => void,
								) => {
									Listeners[Event] = Fn;
								},
							};
						},
					};
				},
			}));
		};

		SetEnv("LAND_MOUNTAIN_GRPC", undefined);

		SetEnv("MOUNTAIN_GRPC_PORT", undefined);

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		SetEnv("LandRoute", undefined);

		SetEnv("MOUNTAIN_ENABLE_TLS", undefined);

		MountReply({ uri: "file:///a" });

		vi.resetModules();

		Relay_Module = await import("../Source/Protocol/Relay.js");

		Relay_Module.RegisterShowTextDocumentResolver(async (URI: string) =>
			URI === "file:///a" ? "land-editor-7" : undefined,
		);

		expect(
			await Relay_Module.CreateRelay({ Timeout: 1000 })(
				"ExtHostRPC/MainThreadTextEditorsShape",

				"$tryShowTextDocument",

				["file:///a", {}],

				MountainRoute,
			),
		).toBe("land-editor-7");

		vi.doUnmock("node:http2");

		MountReply({ success: false });

		vi.resetModules();

		Relay_Module = await import("../Source/Protocol/Relay.js");

		expect(
			await Relay_Module.CreateRelay({ Timeout: 1000 })(
				"ExtHostRPC/MainThreadTextEditorsShape",

				"$tryShowTextDocument",

				["file:///a", {}],

				MountainRoute,
			),
		).toBeUndefined();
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

				MountainRoute,
			),
		).rejects.toThrow("Relay:Address:non_loopback:10.0.0.5");

		const Mount = (
			Mode: "error" | "status" | "connect" | "timeout",

			Handler?: (Stream: any) => void,
		) => {
			vi.doMock("node:http2", () => ({
				connect: () => {
					return {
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

		await expect(
			(await import("../Source/Protocol/Relay.js")).CreateRelay({
				Timeout: 1000,
			})(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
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

		await expect(
			(await import("../Source/Protocol/Relay.js")).CreateRelay({
				Timeout: 1000,
			})(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
			),
		).rejects.toThrow("Relay:Status:16:invalid session token");

		vi.doUnmock("node:http2");

		Mount("connect");

		vi.resetModules();

		await expect(
			(await import("../Source/Protocol/Relay.js")).CreateRelay({
				Timeout: 1000,
			})(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
			),
		).rejects.toThrow("Relay:Connect:ECONNREFUSED");

		vi.doUnmock("node:http2");

		Mount("timeout");

		vi.resetModules();

		await expect(
			(await import("../Source/Protocol/Relay.js")).CreateRelay({
				Timeout: 20,
			})(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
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

			"GroveWASM",

			"InProcess",
		]) {
			expect(Names, Expected).toContain(Expected);
		}

		expect(new Set(Names).size).toBe(Names.length);

		expect(Route.PolicyByName("R1")?.Transport).toBe("Disabled");

		expect(Route.PolicyByName("R3")?.Transport).toBe("Loopback");

		expect(Route.PolicyByName("R12")?.Transport).toBe("Remote");

		expect(Route.PolicyByName("R12")?.TLS).toBe("Required");

		expect(Route.PolicyByName("R24")?.Transport).toBe("Bridge");

		expect(Route.PolicyByName("R24-RustParent")?.Transport).toBe(
			"Loopback",
		);

		expect(Route.PolicyByName("Sidecar")?.Transport).toBe("Loopback");

		expect(Route.PolicyByName("Remote")?.TLS).toBe("Required");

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

				MountainRoute,
			),
		).rejects.toThrow("Relay:Address:non_loopback:10.0.0.5");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("VINE_AUTH_TOKEN", undefined);

		await expect(
			Loopback.CreateRelay({ Address: "127.0.0.1:50051" })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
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

				MountainRoute,
			),
		).rejects.toThrow("Relay:Address:non_loopback:192.168.1.9");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("VINE_AUTH_TOKEN", undefined);

		await expect(
			Loopback.CreateRelay({ Address: "127.0.0.1:50051" })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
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

		await expect(
			(await import("../Source/Protocol/Relay.js")).CreateRelay({
				Address: "127.0.0.1:50051",
			})(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
			),
		).rejects.toThrow("Relay:Policy:Disabled:R1");

		expect(Connect).not.toHaveBeenCalled();
	});

	it("Bridge policy connects over loopback with token", async () => {
		const Captured: any = {};

		vi.doMock("node:http2", () => ({
			connect: (URL: string) => {
				Captured.URL = URL;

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

		expect(
			await Bridge_Module.CreateRelay({ Timeout: 1000 })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
			),
		).toEqual({ bridge: true });

		expect(Captured.URL).toBe("http://127.0.0.1:50051");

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

				MountainRoute,
			),
		).rejects.toThrow("Relay:Policy:TLSRequired:R12");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("MOUNTAIN_ENABLE_TLS", "1");

		await expect(
			Relay.CreateRelay()(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
			),
		).rejects.toThrow("Relay:Policy:CaMissing:R12");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("MOUNTAIN_TLS_CA", "/nonexistent/ca.pem");

		await expect(
			Relay.CreateRelay()(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
			),
		).rejects.toThrow("Relay:Policy:CaUnreadable:/nonexistent/ca.pem");

		expect(Connect).not.toHaveBeenCalled();

		const Temp = await import("node:fs/promises");

		const OS = await import("node:os");

		const Path = await import("node:path");

		const Dir = await Temp.mkdtemp(
			Path.join(OS.tmpdir(), "cocoon-relay-ca-"),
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

				MountainRoute,
			),
		).rejects.toThrow("Relay:Policy:Token:missing:R12");

		expect(Connect).not.toHaveBeenCalled();

		SetEnv("VINE_AUTH_TOKEN", "session-secret");

		const Options: any = {};

		vi.doMock("node:http2", () => ({
			connect: (URL: string, ConnectOptions: any) => {
				Options.URL = URL;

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

		expect(
			await Remote_Module.CreateRelay({ Timeout: 1000 })(
				"ExtHostRPC/MainThreadCommandsShape",

				"$executeCommand",

				[],

				MountainRoute,
			),
		).toEqual({ remote: true });

		expect(Options.URL).toBe("https://10.0.0.5:50051");

		expect(Options.Connect.rejectUnauthorized).toBe(true);

		expect(Buffer.isBuffer(Options.Connect.ca)).toBe(true);

		await Temp.rm(Dir, { force: true, recursive: true });
	});
});
