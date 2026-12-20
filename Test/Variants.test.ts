/**
 * # Cocoon/Test/Variants.test.ts: build, hosting and transport variant gate.
 *
 * @module Test/Variants
 *
 * ## Contract
 *
 * - `variant table preserves every configuration`: `Variants` has `Main`,
 *   `Child`, `Bridge`, `Hooks`, `Bundle`, `Source` rows with `Kind`, `Entry`,
 *   `Config`, `Output`, `Notes`; every `Entry` file exists on disk;
 *   `HostingVariants` has `ServerChild`, `CocoonChild`, `CocoonInProcess`,
 *   `WebWorker`, `Wasm`, `None`; `TransportVariants` has `Pipe`,
 *   `InheritedSocket`, `MessagePort`, `Bridge`, `Stdio`; unsupported rows carry
 *   a non-empty `Reason`.
 * - `SelectVariant resolves content and build from the environment`: default is
 *   `Main` + `Source`; `LAND_EXTHOST_CHILD=1` -> `Child`; `LAND_COCOON_VARIANT`
 *   wins; `Bridge` policy (`LandTransport=Bridge`) -> `Bridge`; production or
 *   `Bundle=true` -> `Bundle`; `LAND_COCOON_BUILD` wins; `BundleTarget` returns
 *   the matching entry/outbase/outdir for `Main`/`Child`/`Bridge`/`Hooks`.
 * - `Bootstrap config selects the variant entry`: importing the ESBuild
 *   Bootstrap config with `LAND_COCOON_VARIANT=Child` / `Bridge` selects the
 *   `Child.ts` / `Bridge/MainContext.ts` entry and its output directory, and
 *   both Bootstrap and Target configs carry the variant defines
 *   (`__LAND_COCOON_VARIANT__`, `__LAND_COCOON_BUILD__`,
 *   `__LAND_COCOON_HOSTING__`, `__LAND_COCOON_TRANSPORT__`).
 * - `prepublishOnly wires every buildable variant entry`: the build script
 *   selects `LAND_COCOON_VARIANT`/`LAND_COCOON_BUILD`, maps every buildable
 *   content entry (`Main`/`Child`/`Bridge`/`Hooks`), builds all bundles for
 *   `All`, and refuses unsupported retained rows (`WebWorker`, `Wasm`,
 *   `InheritedSocket`, `MessagePort`, `Stdio`) explicitly.
 * - `HostingFor and TransportFor map the route record`: hosting from
 *   `ExtensionHost`/route (`CocoonNode` -> `CocoonInProcess`, `LAND_EXTHOST_CHILD=1`
 *   -> `CocoonChild`, `R9` -> `CocoonInProcess`, `ServerNode` -> `ServerChild`,
 *   `WebWorker`/`GroveWasm`/`None` -> retained rows); transport from route
 *   transport (`TauriIPC` -> `Pipe`, `Bridge` -> `Bridge`, `ServerWS` ->
 *   `InheritedSocket`, `TauriChannel` -> `MessagePort`, `WsDirect` -> `Stdio`)
 *   and the `LAND_EXTHOST_TRANSPORT` override.
 * - `Hooks gate optional Telemetry, Debug and DevLog`: `HooksEnabled` defaults
 *   to true, `none` disables, a comma list selects; `Hooks/Debug` `Start`
 *   returns `null` when disabled; `Hooks/Telemetry` `Active` follows the
 *   Telemetry configuration; `Hooks/DevLog` `Log` is silent when disabled.
 * - `RegisterBridge forwards Relay calls and ChildEnvironment is explicit`:
 *   `RegisterBridge` registers handlers through `MainContext` and forwards a
 *   `Relay` method to the supplied hook; `ChildEnvironment` carries
 *   `LAND_VSCODE_OUT`, `VSCODE_EXTHOST_IPC_HOOK`, `VSCODE_PARENT_PID` and
 *   `_VSCODE_FILE_ROOT`.
 * - `MUST` restore `process.env` and the module registry after every test.
 *
 * ## Limits
 *
 * - Does not spawn a child process or run esbuild; `RunChild` is only checked
 *   for its exported shape and `ChildEnvironment` map.
 * - `WebWorker`, `Wasm`, `InheritedSocket`, `MessagePort` and `Stdio` are
 *   asserted as retained `Supported: false` mappings, not exercised.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it, vi } from "vitest";

const Here = path.dirname(fileURLToPath(import.meta.url));

const Root = path.resolve(Here, "..");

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
});

const KeysToClear = [
	"LAND_COCOON_VARIANT",
	"LAND_COCOON_BUILD",
	"LAND_COCOON_HOOKS",
	"LAND_EXTHOST_CHILD",
	"LAND_EXTHOST_TRANSPORT",
	"LandRoute",
	"LandShell",
	"LandWorkbench",
	"LandExtensionHost",
	"LandTransport",
	"LandCompile",
	"NODE_ENV",
	"Bundle",
	"Emit",
	"Capture",
	"Pipe",
	"Trace",
];

function ClearEnv(): void {
	for (const Key of KeysToClear) SetEnv(Key, undefined);
}

describe("Cocoon build variants", () => {
	it("variant table preserves every configuration", async () => {
		ClearEnv();

		const Variants = await import("../Source/Configuration/Variants.js");

		expect(Object.keys(Variants.Variants).sort()).toEqual([
			"Bridge",
			"Bundle",
			"Child",
			"Hooks",
			"Main",
			"Source",
		]);

		for (const Name of [
			"Main",
			"Child",
			"Bridge",
			"Hooks",
			"Bundle",
			"Source",
		] as const) {
			const Row = Variants.Variants[Name];

			expect(Row.Name).toBe(Name);

			expect(["Content", "Build"]).toContain(Row.Kind);

			expect(Row.Config.length).toBeGreaterThan(0);

			expect(Row.Output.length).toBeGreaterThan(0);

			expect(Row.Notes.length).toBeGreaterThan(0);

			expect(
				fs.existsSync(path.join(Root, Row.Entry)),
				Row.Entry,
			).toBe(true);
		}

		expect(
			Object.keys(Variants.HostingVariants).sort(),
		).toEqual([
			"CocoonChild",
			"CocoonInProcess",
			"None",
			"ServerChild",
			"Wasm",
			"WebWorker",
		]);

		expect(
			Object.keys(Variants.TransportVariants).sort(),
		).toEqual([
			"Bridge",
			"InheritedSocket",
			"MessagePort",
			"Pipe",
			"Stdio",
		]);

		for (const Row of Object.values(Variants.HostingVariants)) {
			expect(typeof Row.Supported, Row.Name).toBe("boolean");

			expect(Row.Reason.length, Row.Name).toBeGreaterThan(0);

			expect(Row.ExtensionHost.length, Row.Name).toBeGreaterThan(0);
		}

		for (const Row of Object.values(Variants.TransportVariants)) {
			expect(typeof Row.Supported, Row.Name).toBe("boolean");

			expect(Row.Reason.length, Row.Name).toBeGreaterThan(0);
		}

		expect(Variants.HostingVariants["Wasm"]!.Supported).toBe(false);

		expect(Variants.HostingVariants["WebWorker"]!.Supported).toBe(false);

		expect(Variants.TransportVariants["Pipe"]!.Supported).toBe(true);

		expect(Variants.TransportVariants["Bridge"]!.Supported).toBe(true);
	});

	it("SelectVariant resolves content and build from the environment", async () => {
		ClearEnv();

		SetEnv("NODE_ENV", "test");

		const Variants = await import("../Source/Configuration/Variants.js");

		expect(Variants.ContentVariant()).toBe("Main");

		expect(Variants.BuildMode()).toBe("Source");

		expect(Variants.SelectVariant().Content.Name).toBe("Main");

		expect(Variants.SelectVariant().Build.Name).toBe("Source");

		SetEnv("LAND_EXTHOST_CHILD", "1");

		expect(Variants.ContentVariant()).toBe("Child");

		SetEnv("LAND_COCOON_VARIANT", "Bridge");

		expect(Variants.ContentVariant()).toBe("Bridge");

		SetEnv("LAND_COCOON_VARIANT", undefined);

		SetEnv("LAND_EXTHOST_CHILD", undefined);

		SetEnv("LandRoute", "R24");

		expect(Variants.ContentVariant()).toBe("Bridge");

		SetEnv("LandRoute", undefined);

		SetEnv("LAND_COCOON_VARIANT", "Hooks");

		expect(Variants.ContentVariant()).toBe("Hooks");

		SetEnv("LAND_COCOON_VARIANT", undefined);

		SetEnv("NODE_ENV", "production");

		expect(Variants.BuildMode()).toBe("Bundle");

		SetEnv("NODE_ENV", "test");

		SetEnv("Bundle", "true");

		expect(Variants.BuildMode()).toBe("Bundle");

		SetEnv("LAND_COCOON_BUILD", "Source");

		expect(Variants.BuildMode()).toBe("Source");

		SetEnv("LAND_COCOON_BUILD", "Bundle");

		expect(Variants.BuildMode()).toBe("Bundle");

		ClearEnv();

		expect(Variants.BundleTarget()).toEqual({
			Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

			Outbase: "Source/Bootstrap/Implementation/Cocoon",

			Outdir: "Target/Bootstrap/Implementation/Cocoon",
		});

		SetEnv("LAND_COCOON_VARIANT", "Child");

		expect(Variants.BundleTarget()).toEqual({
			Entry: "Source/Bootstrap/Implementation/Cocoon/Child.ts",

			Outbase: "Source/Bootstrap/Implementation/Cocoon",

			Outdir: "Target/Bootstrap/Implementation/Cocoon/Child",
		});

		SetEnv("LAND_COCOON_VARIANT", "Bridge");

		expect(Variants.BundleTarget()).toEqual({
			Entry: "Source/Bridge/MainContext.ts",

			Outbase: "Source/Bridge",

			Outdir: "Target/Bridge",
		});

		SetEnv("LAND_COCOON_VARIANT", "Hooks");

		expect(Variants.BundleTarget()).toEqual({
			Entry: "Source/Hooks/Telemetry.ts",

			Outbase: "Source/Hooks",

			Outdir: "Target/Hooks",
		});
	});

	it("Bootstrap config selects the variant entry", async () => {
		ClearEnv();

		SetEnv("NODE_ENV", "development");

		SetEnv("LAND_COCOON_VARIANT", "Child");

		vi.resetModules();

		const ChildConfig = (
			await import(
				"../Source/Configuration/ESBuild/Config/Bootstrap/Config.js"
			)
		).default;

		expect(ChildConfig.entryPoints).toEqual([
			"Source/Bootstrap/Implementation/Cocoon/Child.ts",
		]);

		expect(ChildConfig.outdir).toBe(
			"Target/Bootstrap/Implementation/Cocoon/Child",
		);

		SetEnv("LAND_COCOON_VARIANT", "Bridge");

		vi.resetModules();

		const BridgeConfig = (
			await import(
				"../Source/Configuration/ESBuild/Config/Bootstrap/Config.js"
			)
		).default;

		expect(BridgeConfig.entryPoints).toEqual([
			"Source/Bridge/MainContext.ts",
		]);

		expect(BridgeConfig.outbase).toBe("Source/Bridge");

		expect(BridgeConfig.outdir).toBe("Target/Bridge");

		const BridgeDefine = BridgeConfig.define ?? {};

		expect(BridgeDefine["__LAND_COCOON_VARIANT__"]).toBe('"Bridge"');

		expect(BridgeDefine["__LAND_COCOON_BUILD__"]).toBe('"Source"');

		expect(BridgeDefine["__LAND_COCOON_HOSTING__"]).toBe(
			'"CocoonInProcess"',
		);

		expect(BridgeDefine["__LAND_COCOON_TRANSPORT__"]).toBe('"Pipe"');

		SetEnv("LAND_COCOON_VARIANT", "Main");

		SetEnv("NODE_ENV", "production");

		SetEnv("Bundle", "true");

		vi.resetModules();

		const Target = (
			await import(
				"../Source/Configuration/ESBuild/Config/Target/Config.js"
			)
		).default;

		const Merged = await Target({ plugins: [] });

		const Define = Merged.define ?? {};

		expect(Define["__LAND_COCOON_VARIANT__"]).toBe('"Main"');

		expect(Define["__LAND_COCOON_BUILD__"]).toBe('"Bundle"');

		expect(Define["__LAND_COCOON_HOSTING__"]).toBe('"CocoonInProcess"');

		expect(Define["__LAND_COCOON_TRANSPORT__"]).toBe('"Pipe"');
	});

	it("prepublishOnly wires every buildable variant entry", async () => {
		ClearEnv();

		const Script = fs.readFileSync(
			path.join(Root, "Source", "prepublishOnly.sh"),
			"utf8",
		);

		for (const Marker of [
			"LAND_COCOON_VARIANT",
			"LAND_COCOON_BUILD",
			"Configuration/ESBuild/Bootstrap.js",
			"Configuration/ESBuild/Target.js",
			"unsupported variant:",
			"Source/Bootstrap/Implementation/Cocoon/Main.ts",
			"Source/Bootstrap/Implementation/Cocoon/Child.ts",
			"Source/Bridge/MainContext.ts",
			"Source/Hooks/Telemetry.ts",
		]) {
			expect(Script, Marker).toContain(Marker);
		}

		for (const Unsupported of [
			"WebWorker",
			"Wasm",
			"InheritedSocket",
			"MessagePort",
			"Stdio",
		]) {
			expect(Script, Unsupported).toContain(Unsupported);
		}

		expect(Script).toContain("build_all_bundles");

		expect(Script).toContain('LAND_COCOON_VARIANT="$Name" Build');
	});

	it("HostingFor and TransportFor map the route record", async () => {
		ClearEnv();

		const Variants = await import("../Source/Configuration/Variants.js");

		const Relay = await import("../Source/Configuration/Route.js");

		expect(Variants.HostingFor(Relay.RouteFromEnv()).Name).toBe(
			"CocoonInProcess",
		);

		SetEnv("LAND_EXTHOST_CHILD", "1");

		expect(Variants.HostingFor(Relay.RouteFromEnv()).Name).toBe(
			"CocoonChild",
		);

		SetEnv("LAND_EXTHOST_CHILD", undefined);

		expect(
			Variants.HostingFor({
				Compile: [],

				ExtensionHost: "CocoonNode",

				Route: "R9",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Static",
			}).Name,
		).toBe("CocoonInProcess");

		expect(
			Variants.HostingFor({
				Compile: [],

				ExtensionHost: "ServerNode",

				Route: "R1",

				Shell: "Browser",

				Transport: "ServerWS",

				Workbench: "Server",
			}).Name,
		).toBe("ServerChild");

		expect(
			Variants.HostingFor({
				Compile: [],

				ExtensionHost: "WebWorker",

				Route: "R10",

				Shell: "Browser",

				Transport: "TauriIPC",

				Workbench: "Static",
			}).Supported,
		).toBe(false);

		expect(
			Variants.HostingFor({
				Compile: [],

				ExtensionHost: "GroveWasm",

				Route: "R6",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Static",
			}).Name,
		).toBe("Wasm");

		expect(
			Variants.HostingFor({
				Compile: [],

				ExtensionHost: "None",

				Route: "R4",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Static",
			}).Name,
		).toBe("None");

		expect(Variants.TransportFor(Relay.RouteFromEnv()).Name).toBe("Pipe");

		expect(
			Variants.TransportFor({
				Compile: [],

				ExtensionHost: "CocoonNode",

				Route: "R24",

				Shell: "Tauri",

				Transport: "Bridge",

				Workbench: "Static",
			}).Name,
		).toBe("Bridge");

		expect(
			Variants.TransportFor({
				Compile: [],

				ExtensionHost: "ServerNode",

				Route: "R1",

				Shell: "Browser",

				Transport: "ServerWS",

				Workbench: "Server",
			}).Name,
		).toBe("InheritedSocket");

		expect(
			Variants.TransportFor({
				Compile: [],

				ExtensionHost: "CocoonNode",

				Route: "R26",

				Shell: "Tauri",

				Transport: "TauriChannel",

				Workbench: "Static",
			}).Name,
		).toBe("MessagePort");

		SetEnv("LAND_EXTHOST_TRANSPORT", "Bridge");

		expect(Variants.TransportFor(Relay.RouteFromEnv()).Name).toBe(
			"Bridge",
		);
	});

	it("Hooks gate optional Telemetry, Debug and DevLog", async () => {
		ClearEnv();

		const Enabled = await import("../Source/Hooks/Enabled.js");

		expect(Enabled.HooksEnabled("Telemetry")).toBe(true);

		SetEnv("LAND_COCOON_HOOKS", "none");

		expect(Enabled.HooksEnabled("Telemetry")).toBe(false);

		SetEnv("LAND_COCOON_HOOKS", "telemetry, Debug");

		expect(Enabled.HooksEnabled("Telemetry")).toBe(true);

		expect(Enabled.HooksEnabled("Debug")).toBe(true);

		expect(Enabled.HooksEnabled("DevLog")).toBe(false);

		const Debug = await import("../Source/Hooks/Debug.js");

		expect(Debug.Start()).toBeNull();

		const DevLog = await import("../Source/Hooks/DevLog.js");

		expect(DevLog.Enabled()).toBe(false);

		DevLog.Log("test", "silent");

		SetEnv("LAND_COCOON_HOOKS", undefined);

		SetEnv("NODE_ENV", "test");

		SetEnv("Emit", "true");

		SetEnv("Capture", "true");

		SetEnv("Pipe", "http://127.0.0.1:4318");

		vi.resetModules();

		const Telemetry = await import("../Source/Hooks/Telemetry.js");

		expect(Telemetry.Active()).toBe(true);

		Telemetry.Span("test", 1n, 2n, [["k", "v"]]);

		expect(typeof Telemetry.TraceIdentifier()).toBe("string");

		SetEnv("LAND_COCOON_HOOKS", "none");

		vi.resetModules();

		const DisabledTelemetry = await import(
			"../Source/Hooks/Telemetry.js"
		);

		expect(DisabledTelemetry.Active()).toBe(false);
	});

	it("RegisterBridge forwards Relay calls and ChildEnvironment is explicit", async () => {
		ClearEnv();

		const Bridge = await import("../Source/Bridge/MainContext.js");

		const { NewLedger } = await import(
			"../Source/Protocol/MainContext.js"
		);

		const Registered = new Map<string, any>();

		const RPC = {
			set: (Identifier: string, Handler: any) =>
				Registered.set(Identifier, Handler),
		};

		const Calls: Array<[string, string, any[]]> = [];

		const Ledger = Bridge.RegisterBridge(
			RPC,

			{ MainThreadCommandsShape: "MainThreadCommandsShape" },

			NewLedger(),

			(Surface: string, Method: string, Arguments: any[]) => {
				Calls.push([Surface, Method, Arguments]);

				return Promise.resolve("bridged");
			},
		);

		await expect(
			Registered.get("MainThreadCommandsShape").$executeCommand("cmd"),
		).resolves.toBe("bridged");

		expect(Calls).toEqual([
			[
				"ExtHostRPC/MainThreadCommandsShape",
				"$executeCommand",
				["cmd"],
			],
		]);

		expect(Ledger.Relay).toBe(1);

		const Child = await import(
			"../Source/Bootstrap/Implementation/Cocoon/Child.js"
		);

		expect(typeof Child.RunChild).toBe("function");

		expect(Child.ChildEnvironment("/tmp/out", 4242)).toEqual({
			LAND_VSCODE_OUT: "/tmp/out",

			VSCODE_EXTHOST_IPC_HOOK: process.env["VSCODE_EXTHOST_IPC_HOOK"] ?? "",

			VSCODE_PARENT_PID: "4242",

			_VSCODE_FILE_ROOT: "/tmp/out",
		});
	});
});