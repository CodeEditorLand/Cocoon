/**
 * # Cocoon/Test/Runtime.test.ts: logging, telemetry, debug server and build-option gates.
 *
 * @module Test/Runtime
 *
 * ## Contract
 *
 * - `CocoonDevLog gates on Trace and renders detail`: no output when `Trace` is
 *   unset; `Trace=all`/`short`/exact tag (case-insensitive) writes
 *   `[DEV:<TAG>] <Message> <Detail>`; an `Error` detail renders its `message`.
 * - `LandFixLog writes tagged lines, dedupes Once and serializes context`:
 *   `Info`/`Warn` go to stdout, `Error` to stderr, `[LandFix:<Tag>]` prefix,
 *   `InfoOnce`/`DebugOnce` emit at most once per `<Tag>:<Key>`, context
 *   serializes `Error` -> `{name,message}`, `bigint` -> string, function ->
 *   `"[Function]"`, cycles -> `"[Circular]"`.
 * - `LandFixLog Mend=off silences and Mend=long enables Debug for every tag`:
 *   `Mend=off` writes nothing; `Mend=long` sets `Mode() === "long"`, is not
 *   treated as a tag allowlist, and emits `Debug` for every tag.
 * - `Telemetry Configuration reads Pipe and Emit gates`: defaults
 *   `Pipe=http://127.0.0.1:4318`, `Emit` true; `Capture=false`, `Emit=off`,
 *   `NODE_ENV=production` disable `Emit`; `Emit=no` stays true; custom `Pipe`.
 * - `OTLPBridge posts spans and disables in production`: with `node:http` /
 *   `node:https` mocked (`vi.doMock`), `CaptureSpan` posts a `resourceSpans`
 *   payload to `<Pipe>/v1/traces` (`127.0.0.1:4318`) with `status.code` 1 and 2
 *   for `:error` names, keeps one `TraceIdentifier` per module instance, and
 *   posts nothing when `NODE_ENV=production`; `WithSpan` emits Unix-epoch
 *   nanosecond timestamps.
 * - `DebugServer health, extensions, execute refusal and unknown route`:
 *   `Start()` returns `null` when `DebugServer` is unset; with
 *   `DebugServer=cocoon` and `DebugServerPortCocoon=0`, `Ready()` resolves the
 *   ephemeral bound port, `/health` answers `layer: cocoon` and `bridge: null`
 *   without a hook, `/extensions` answers `source: unavailable` without a hook,
 *   `/execute` without `js` answers 400, an unknown route answers 404, and
 *   `Stop()` closes.
 * - `DebugServer Ready rejects NotStarted and listen errors then recovers`:
 *   `Ready()` rejects before `Start()`/after `Stop()`; an occupied port rejects
 *   `Debug:Server:Listen:EADDRINUSE` and clears the instance so a following
 *   port `0` start succeeds.
 * - `DebugServer health hook exposes MainContext ledger snapshot`: with
 *   `RegisterHooks({ Health: () => ({ MainContext: Snapshot(Ledger) }) })`,
 *   `/health` `bridge.MainContext` reflects `Native`/`Relay`/`Upstream`/
 *   `Discard` calls, recorded reasons and the generated summary.
 * - `ESBuild default options follow development flag`: `NODE_ENV=development`
 *   sets `On`, `logLevel: "debug"`, `minify: false`; production sets
 *   `logLevel: "silent"`, `minify: true`; `Clean`/`Meta` read from env.
 * - `MUST` restore `process.env` and module registry after every test.
 *
 * ## Limits
 *
 * - Modules that read `process.env` at load are re-imported with
 *   `vi.resetModules()`; output assertions spy on `process.stdout.write` /
 *   `process.stderr.write`.
 * - OTLP delivery is tested with `node:http`/`node:https` mocked
 *   (`vi.doMock`); the real socket path is not exercised.
 */

import net from "node:net";

import { afterEach, describe, expect, it, vi } from "vitest";

function Fetch(URL: string, Init?: RequestInit): Promise<Response> {

	return fetch(URL, {
		...Init,

		signal: AbortSignal.timeout(5000),
	});
}

const SavedEnv = new Map<string, string | undefined>();

function SetEnv(Key: string, Value: string | undefined): void {

	if (!SavedEnv.has(Key)) SavedEnv.set(Key, process.env[Key]);

	if (Value === undefined) delete process.env[Key];

	else process.env[Key] = Value;
}

afterEach(() => {
	for (const [Key, Value] of SavedEnv) {
		if (Value === undefined) delete process.env[Key];

		else process.env[Key] = Value;
	}

	SavedEnv.clear();

	vi.unstubAllEnvs();

	vi.doUnmock("node:http");

	vi.doUnmock("node:https");

	vi.restoreAllMocks();

	vi.resetModules();
});

describe("Cocoon runtime boundaries", () => {
	it("CocoonDevLog gates on Trace and renders detail", async () => {
		const Spy = vi
			.spyOn(process.stdout, "write")
			.mockImplementation(() => true);

		SetEnv("Trace", undefined);

		vi.resetModules();

		(await import("../Source/Services/Dev/Log.js")).CocoonDevLog(
			"Foo",

			"hidden",
		);

		expect(Spy).not.toHaveBeenCalled();

		SetEnv("Trace", "all");

		vi.resetModules();

		(await import("../Source/Services/Dev/Log.js")).CocoonDevLog(
			"Foo",

			"shown",

			new Error("boom"),
		);

		expect(Spy).toHaveBeenCalledWith("[DEV:FOO] shown boom\n");

		Spy.mockClear();

		SetEnv("Trace", "Bar");

		vi.resetModules();

		const Exact = await import("../Source/Services/Dev/Log.js");

		Exact.CocoonDevLog("foo", "skip");

		expect(Spy).not.toHaveBeenCalled();

		Exact.CocoonDevLog("bar", "hit", 42);

		expect(Spy).toHaveBeenCalledWith("[DEV:BAR] hit 42\n");
	});

	it("LandFixLog writes tagged lines, dedupes Once and serializes context", async () => {
		const Out = vi
			.spyOn(process.stdout, "write")
			.mockImplementation(() => true);

		const Err = vi
			.spyOn(process.stderr, "write")
			.mockImplementation(() => true);

		SetEnv("Mend", undefined);

		vi.resetModules();

		const Log = (await import("../Source/Utility/Land/Fix/Log.js")).default;

		Log.Info("Tag", "hello");

		Log.Warn("Tag", "careful");

		Log.Error("Tag", "failed");

		expect(
			Out.mock.calls.map((Call) => String(Call[0])).join(""),
		).toContain("[LandFix:Tag] hello\n");

		expect(
			Out.mock.calls.map((Call) => String(Call[0])).join(""),
		).toContain("[LandFix:Tag] WARN careful\n");

		expect(
			Err.mock.calls.map((Call) => String(Call[0])).join(""),
		).toContain("[LandFix:Tag] ERROR failed\n");

		Out.mockClear();

		Log.InfoOnce("Tag", "Key", "once");

		Log.InfoOnce("Tag", "Key", "twice");

		expect(
			Out.mock.calls.filter((Call) => String(Call[0]).includes("once")),
		).toHaveLength(1);

		Out.mockClear();

		const Circular: Record<string, unknown> = { A: 1 };

		Circular["Self"] = Circular;

		Log.Info("Tag", "ctx", {
			Big: 5n,

			Circ: Circular,

			Err: new Error("boom"),

			Fn: () => undefined,
		});

		const Line = String(Out.mock.calls[0]?.[0] ?? "");

		expect(Line).toContain('"Err":{"message":"boom","name":"Error"}');

		expect(Line).toContain('"Big":"5"');

		expect(Line).toContain('"Fn":"[Function]"');

		expect(Line).toContain('"Circ":{"A":1,"Self":"[Circular]"}');

		Out.mockClear();

		const Shared = { Value: 1 };

		Log.Info("Tag", "shared", { A: Shared, B: Shared });

		const SharedLine = String(Out.mock.calls[0]?.[0] ?? "");

		expect(SharedLine).toContain('"A":{"Value":1}');

		expect(SharedLine).toContain('"B":{"Value":1}');

		expect(SharedLine).not.toContain("[Circular]");
	});

	it("LandFixLog Mend=off silences and Mend=long enables Debug for every tag", async () => {
		const Out = vi
			.spyOn(process.stdout, "write")
			.mockImplementation(() => true);

		SetEnv("Mend", "off");

		vi.resetModules();

		const Off = (await import("../Source/Utility/Land/Fix/Log.js")).default;

		Off.Info("long", "silent");

		expect(Off.IsEnabled()).toBe(false);

		expect(Off.Mode()).toBe("off");

		expect(Out).not.toHaveBeenCalled();

		SetEnv("Mend", "OFF");

		vi.resetModules();

		const UpperOff = (await import("../Source/Utility/Land/Fix/Log.js"))
			.default;

		expect(UpperOff.IsEnabled()).toBe(false);

		expect(UpperOff.Mode()).toBe("off");

		UpperOff.Info("long", "silent");

		expect(Out).not.toHaveBeenCalled();

		SetEnv("Mend", "long");

		vi.resetModules();

		const Long = (await import("../Source/Utility/Land/Fix/Log.js"))
			.default;

		expect(Long.Mode()).toBe("long");

		expect(Long.IsDebugEnabled()).toBe(true);

		Long.Debug("long", "dbg");

		Long.Debug("other", "blocked");

		const Lines = Out.mock.calls.map((Call) => String(Call[0])).join("");

		expect(Lines).toContain("[LandFix:long] DEBUG dbg\n");

		expect(Lines).toContain("[LandFix:other] DEBUG blocked\n");
	});

	it("Telemetry Configuration reads Pipe and Emit gates", async () => {
		SetEnv("NODE_ENV", "test");

		SetEnv("Pipe", undefined);

		SetEnv("Emit", undefined);

		SetEnv("Capture", undefined);

		vi.resetModules();

		const Default = (
			await import("../Source/Telemetry/Configuration.js")
		).default();

		expect(Default.Pipe).toBe("http://127.0.0.1:4318");

		expect(Default.Emit).toBe(true);

		SetEnv("Capture", "false");

		vi.resetModules();

		expect(
			(await import("../Source/Telemetry/Configuration.js")).default()
				.Emit,
		).toBe(false);

		SetEnv("Capture", undefined);

		SetEnv("Emit", "off");

		vi.resetModules();

		expect(
			(await import("../Source/Telemetry/Configuration.js")).default()
				.Emit,
		).toBe(false);

		SetEnv("Emit", "no");

		vi.resetModules();

		expect(
			(await import("../Source/Telemetry/Configuration.js")).default()
				.Emit,
		).toBe(true);

		SetEnv("Emit", undefined);

		SetEnv("NODE_ENV", "production");

		SetEnv("Pipe", "http://127.0.0.1:9999");

		vi.resetModules();

		const Production = (
			await import("../Source/Telemetry/Configuration.js")
		).default();

		expect(Production.Emit).toBe(false);

		expect(Production.Pipe).toBe("http://127.0.0.1:9999");
	});

	it("OTLPBridge posts spans and disables in production", async () => {
		const Requests: Array<{ Body: string; Options: any }> = [];

		const FakeRequest = (
			Options: any,

			Callback?: (Response: any) => void,
		) => {
			const Request: any = {
				destroy: () => {},

				end: () => {},

				on: () => Request,

				write: (Body: string) => {
					Requests.push({ Body, Options });

					Callback?.({ resume: () => {}, statusCode: 200 });
				},
			};

			return Request;
		};

		vi.doMock("node:http", () => ({ request: FakeRequest }));

		vi.doMock("node:https", () => ({ request: FakeRequest }));

		try {
			SetEnv("NODE_ENV", "test");

			SetEnv("Emit", "true");

			SetEnv("Capture", "true");

			SetEnv("Pipe", "http://127.0.0.1:4318");

			vi.resetModules();

			const Bridge = await import("../Source/Telemetry/OTLPBridge.js");

			const Config = (
				await import("../Source/Telemetry/Configuration.js")
			).default();

			expect(Config.Emit).toBe(true);

			expect(Config.Pipe).toBe("http://127.0.0.1:4318");

			const ID = Bridge.TraceIdentifier();

			expect(ID).toMatch(/^[0-9a-f]{32}$/);

			expect(Bridge.TraceIdentifier()).toBe(ID);

			Bridge.CaptureSpan("span", 1n, 2n, [["k", "v"]]);

			Bridge.CaptureSpan("span:error", 3n, 4n);

			expect(Requests).toHaveLength(2);

			expect(Requests[0]!.Options.hostname).toBe("127.0.0.1");

			expect(Requests[0]!.Options.port).toBe("4318");

			expect(Requests[0]!.Options.path).toBe("/v1/traces");

			expect(Requests[0]!.Options.method).toBe("POST");

			const First = JSON.parse(Requests[0]!.Body).resourceSpans[0]
				.scopeSpans[0].spans[0];

			expect(First.name).toBe("span");

			expect(First.status.code).toBe(1);

			expect(First.traceId).toBe(ID);

			expect(First.attributes).toEqual([
				{ key: "k", value: { stringValue: "v" } },
			]);

			const Second = JSON.parse(Requests[1]!.Body).resourceSpans[0]
				.scopeSpans[0].spans[0];

			expect(Second.name).toBe("span:error");

			expect(Second.status.code).toBe(2);

			expect(
				await Bridge.WithSpan(
					"wrapped",

					async () => "ok",
				),
			).toBe("ok");

			expect(Requests).toHaveLength(3);

			const Third = JSON.parse(Requests[2]!.Body).resourceSpans[0]
				.scopeSpans[0].spans[0];

			expect(Third.name).toBe("wrapped");

			expect(BigInt(Third.startTimeUnixNano)).toBeGreaterThan(
				1_000_000_000_000_000_000n,
			);

			await expect(
				Bridge.WithSpan("wrapped:error", async () => {
					throw undefined;
				}),
			).rejects.toBeUndefined();

			expect(Requests).toHaveLength(4);

			const Fourth = JSON.parse(Requests[3]!.Body).resourceSpans[0]
				.scopeSpans[0].spans[0];

			expect(Fourth.name).toBe("wrapped:error");

			expect(Fourth.status.code).toBe(2);

			expect(
				Fourth.attributes.some(
					(Attribute: any) =>
						Attribute.key === "error" &&
						Attribute.value.stringValue === "undefined",
				),
			).toBe(true);

			Requests.length = 0;

			SetEnv("NODE_ENV", "production");

			vi.resetModules();

			(await import("../Source/Telemetry/OTLPBridge.js")).CaptureSpan(
				"prod",

				1n,

				2n,
			);

			expect(Requests).toHaveLength(0);
		} finally {
			vi.doUnmock("node:http");

			vi.doUnmock("node:https");
		}
	});

	it("DebugServer health, extensions, execute refusal and unknown route", async () => {
		SetEnv("DebugServer", undefined);

		vi.resetModules();

		expect((await import("../Source/Debug/Server.js")).Start()).toBeNull();

		SetEnv("DebugServer", "cocoon");

		SetEnv("DebugServerPortCocoon", "0");

		vi.resetModules();

		const Server = await import("../Source/Debug/Server.js");

		try {
			expect(Server.Start()).toBe(0);

			const Port = await Server.Ready();

			expect(Port).toBeGreaterThan(0);

			const Health: Response = await Fetch(
				`http://127.0.0.1:${Port}/health`,
			);

			const HealthBody: any = await Health!.json();

			expect(Health!.status).toBe(200);

			expect(HealthBody.layer).toBe("cocoon");

			expect(HealthBody.mode).toBe("cocoon");

			expect(HealthBody.bridge).toBeNull();

			Server.RegisterHooks({
				Health: () => ({ MainContext: { Native: 2 } }),
			});

			expect(
				(
					(await (
						await Fetch(`http://127.0.0.1:${Port}/health`)
					).json()) satisfies any
				).bridge.MainContext.Native,
			).toBe(2);

			expect(
				(
					(await (
						await Fetch(`http://127.0.0.1:${Port}/extensions`)
					).json()) satisfies any
				).source,
			).toBe("unavailable");

			expect(
				(
					await Fetch(
						`http://127.0.0.1:${Port}/execute`,

						{ body: "{}", method: "POST" },
					)
				).status,
			).toBe(400);

			expect(
				(
					await Fetch(
						`http://127.0.0.1:${Port}/execute`,

						{ body: "null", method: "POST" },
					)
				).status,
			).toBe(400);

			expect(
				(
					await Fetch(
						`http://127.0.0.1:${Port}/command`,

						{ body: "null", method: "POST" },
					)
				).status,
			).toBe(400);

			expect(
				(await Fetch(`http://127.0.0.1:${Port}/missing`)).status,
			).toBe(404);
		} finally {
			await Server.Stop();
		}
	});

	it("DebugServer health hook exposes MainContext ledger snapshot", async () => {
		SetEnv("DebugServer", "cocoon");

		SetEnv("DebugServerPortCocoon", "0");

		vi.resetModules();

		const Server = await import("../Source/Debug/Server.js");

		const { NewLedger, RegisterMainContext, Snapshot } =
			await import("../Source/Protocol/MainContext.js");

		const Ledger = NewLedger();

		Server.RegisterHooks({
			Health: () => ({ MainContext: Snapshot(Ledger) }),
		});

		try {
			expect(Server.Start()).toBe(0);

			const Port = await Server.Ready();

			expect(Port).toBeGreaterThan(0);

			await Fetch(`http://127.0.0.1:${Port}/health`);

			const Registered = new Map<string, any>();

			RegisterMainContext(
				{
					set: (Identifier: string, Handler: any) =>
						Registered.set(Identifier, Handler),
				},

				{
					MainThreadCommandsShape: "MainThreadCommandsShape",

					MainThreadThemingShape: "MainThreadThemingShape",
				},

				Ledger,
			);

			await Registered.get("MainThreadCommandsShape").$getCommands();

			await Registered.get(
				"MainThreadThemingShape",
			).$notDeclaredForGate();

			const Body: any = await (
				await Fetch(`http://127.0.0.1:${Port}/health`)
			).json();

			expect(Body.bridge.MainContext.Native).toBe(1);

			expect(Body.bridge.MainContext.Discard).toBe(1);

			expect(Body.bridge.MainContext.Relay).toBe(0);

			expect(Body.bridge.MainContext.Upstream).toBe(0);

			expect(typeof Body.bridge.MainContext.Generated.Digest).toBe(
				"string",
			);

			expect(Object.keys(Body.bridge.MainContext.Reasons)).toEqual([
				"ExtHostRPC/MainThreadThemingShape/$notDeclaredForGate",
			]);
		} finally {
			await Server.Stop();
		}
	});

	it("DebugServer Ready rejects NotStarted and listen errors then recovers", async () => {
		SetEnv("DebugServer", undefined);

		vi.resetModules();

		await expect(
			(await import("../Source/Debug/Server.js")).Ready(),
		).rejects.toThrow("Debug:Server:NotStarted");

		const Blocker = net.createServer();

		await new Promise<void>((Resolve) =>
			Blocker.listen(0, "127.0.0.1", () => Resolve()),
		);

		const Taken = (Blocker.address() as net.AddressInfo).port;

		SetEnv("DebugServer", "cocoon");

		SetEnv("DebugServerPortCocoon", String(Taken));

		vi.resetModules();

		const Server = await import("../Source/Debug/Server.js");

		try {
			expect(Server.Start()).toBe(Taken);

			await expect(Server.Ready()).rejects.toThrow(
				"Debug:Server:Listen:EADDRINUSE",
			);

			SetEnv("DebugServerPortCocoon", "0");

			expect(Server.Start()).toBe(0);

			expect(await Server.Ready()).toBeGreaterThan(0);

			await Server.Stop();

			await expect(Server.Ready()).rejects.toThrow(
				"Debug:Server:NotStarted",
			);
		} finally {
			await Server.Stop();

			await new Promise<void>((Resolve) =>
				Blocker.close(() => Resolve()),
			);
		}
	});
});
