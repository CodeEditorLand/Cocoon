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
 *   `WebWorker`, `WASM`, `None`; `TransportVariants` has `Pipe`,
 *   `InheritedSocket`, `MessagePort`, `Bridge`, `Stdio`; unsupported rows carry
 *   a non-empty `Reason`.
 * - `variant tables derive from FeatureCore profiles and reject hand tables`:
 *   every FeatureCore `ExtensionHost` yields derived hosting rows (only the
 *   `GroveWASM` host is unsupported), every FeatureCore profile route
 *   transport resolves to a derived transport row, and the Value modules
 *   derive from `FeatureCore/Runtime.js` and `BundleTarget.js` instead of
 *   literal row tables.
 * - `SelectVariant resolves content and build from the environment`: default is
 *   `Main` + `Source`; `LAND_EXTHOST_CHILD=1` -> `Child`; `LAND_COCOON_VARIANT`
 *   wins; `Bridge` policy (`LandTransport=Bridge`) -> `Bridge`; production or
 *   `Bundle=true` -> `Bundle`; `LAND_COCOON_BUILD` wins; `BundleTarget` returns
 *   the matching entry/outbase/outdir for `Main`/`Child`/`Bridge`/`Hooks`.
 * - `bundle config points at the one BundlePlan owner`: every variant row's
 *   `Config` names `Configuration/BundlePlan.js`.
 * - `prepublishOnly wires every buildable variant entry`: the build script
 *   selects `LAND_COCOON_VARIANT`/`LAND_COCOON_BUILD`, maps every buildable
 *   content entry (`Main`/`Child`/`Bridge`/`Hooks`), builds all bundles for
 *   `All`, and refuses hosting/transport names passed as content variants
 *   (`WASM` remains a retained `Supported: false` row: Mountain's Grove
 *   sidecar hosts GroveWASM routes, not Cocoon).
 * - `HostingFor and TransportFor map the route record`: hosting from
 *   `ExtensionHost`/route (`CocoonNode` -> `CocoonInProcess`, `LAND_EXTHOST_CHILD=1`
 *   -> `CocoonChild`, `R9` -> `CocoonInProcess`, `ServerNode` -> `ServerChild`,
 *   `WebWorker` -> `WebWorker` (supported; transport defaults to `MessagePort`),
 *   `GroveWASM` -> retained `WASM` row (unsupported in Cocoon: Mountain's
 *   Grove sidecar hosts GroveWASM routes), `None` -> `None`); transport from
 *   route
 *   transport (`TauriIPC` -> `Pipe`, `Bridge` -> `Bridge`, `ServerWS` ->
 *   `InheritedSocket`, `TauriChannel` -> `Pipe` (renderer channel is
 *   Mountain-side; WebWorker host still forces `MessagePort`), `WsDirect`/
 *   `WebSocketDirect` -> `Stdio`) and the `LAND_EXTHOST_TRANSPORT` override.
 * - `Hooks gate optional Telemetry, Debug and DevLog`: `HooksEnabled` defaults
 *   to true, `none` disables, a comma list selects; `Hooks/Debug` `Start`
 *   returns `null` when disabled; `Hooks/Telemetry` `Active` follows the
 *   Telemetry configuration; `Hooks/DevLog` `Log` is silent when disabled.
 * - `RegisterBridge forwards Relay calls and ChildEnvironment is explicit`:
 *   `RegisterBridge` registers handlers through `MainContext`, forwards a
 *   non-MainThread `Relay` method to the supplied hook, and refuses a
 *   stock-owned `AwaitRenderer` row without a renderer sink with a typed
 *   `NoRendererSink` error; `ChildEnvironment` carries `LAND_VSCODE_OUT`,
 *   `VSCODE_EXTHOST_IPC_HOOK`, `VSCODE_PARENT_PID` and `_VSCODE_FILE_ROOT`.
 * - `worker and stdio entries are real modules with MessagePort shims`: the
 *   compiled worker and stdio entry modules mention `process.parentPort`,
 *   `VSCODE_WILL_SEND_MESSAGE_PORT` and `extensionHostProcess.js`; stdio
 *   framing uses 4-byte length reads/writes and reserves stdout for frames.
 *   The runner modules start those entry files without `eval: true` or
 *   `--input-type=module -e`.
 * - `RunWorker hosts a dummy extension host over MessagePort`: a real
 *   worker_threads worker with a temp `extensionHostProcess.js` handshakes
 *   Ready -> InitData -> Initialized, creates `RPCProtocol` and round-trips
 *   `ping`/`pong`; cleanup terminates the worker.
 * - `ResolveWorkerEntry prefers the upstream browser worker original when
 *   present`: the single selection rule returns `Browser` for a tree carrying
 *   `vs/workbench/api/worker/extensionHostWorker.js` and `Node` otherwise.
 * - `RunWorker hosts a dummy browser extension-host worker over MessagePort`:
 *   a real worker_threads worker running `BrowserWorkerEntry` against a temp
 *   upstream-shaped `extensionHostWorker.js` (`create()` factory, `vscode.init`
 *   message, posted MessagePort) handshakes Ready -> InitData -> Initialized,
 *   creates `RPCProtocol` and round-trips `ping`/`pong`; cleanup terminates the
 *   worker.
 * - `RunStdio frames a dummy extension host over stdio`: a real spawned child
 *   with the same dummy entry handshakes and round-trips `ping`/`pong` over
 *   4-byte length-prefixed stdin/stdout frames; cleanup kills the child.
 * - `RunPort closes a stalled handshake after TimeoutMs`: a port that never
 *   delivers `Ready` is closed once the configured timeout elapses and cleanup
 *   stays idempotent.
 * - `TerminateChild sends SIGKILL after the termination budget`.
 * - `MUST` restore `process.env` and the module registry after every test.
 *
 * ## Limits
 *
 * - Worker/stdio tests use a stub Rest `Load` and a minimal dummy
 *   `extensionHostProcess.js` (handshake bytes + ping/pong), not the full
 *   vanilla extension host.
 * - `WASM` remains a retained `Supported: false` mapping: `GroveWASM` routes
 *   launch Mountain's Grove sidecar (`LaunchAndManageGroveSideCar`,
 *   `ExtensionHostGrove`); Cocoon does not host the Grove WASM extension host.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
	ProfileFeatures,
	ProfileKind,
	ProfileNames,
} from "@codeeditorland/common/Generated/FeatureCore/Runtime.js";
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

	"LAND_EXTHOST_SOCKET",

	"LAND_EXTHOST_FD",

	"VSCODE_EXTHOST_FD",

	"VSCODE_EXTHOST_IPC_HOOK",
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

		expect(Object.keys(Variants.HostingVariants).sort()).toEqual([
			"CocoonChild",

			"CocoonInProcess",

			"None",

			"ServerChild",

			"WASM",

			"WebWorker",
		]);

		expect(Object.keys(Variants.TransportVariants).sort()).toEqual([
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

			expect(typeof Row.Mode, Row.Name).toBe("string");

			expect(typeof Row.Entry, Row.Name).toBe("string");

			expect(Array.isArray(Row.Transports), Row.Name).toBe(true);

			expect(Array.isArray(Row.Features), Row.Name).toBe(true);

			if (
				Row.Mode === "InProcess" ||
				Row.Mode === "Child" ||
				Row.Mode === "Worker"
			) {
				expect(Row.Transports.length, Row.Name).toBeGreaterThan(0);

				expect(Row.Features.length, Row.Name).toBeGreaterThan(0);
			}
		}

		expect(Variants.HostingVariants["WebWorker"]!.Entry).toBe(
			"BrowserExtensionHost",
		);

		expect(Variants.HostingVariants["WebWorker"]!.Transports).toEqual([
			"MessagePort",
		]);

		expect(Variants.HostingVariants["CocoonInProcess"]!.Entry).toBe(
			"NodeExtensionHost",
		);

		for (const Row of Object.values(Variants.TransportVariants)) {
			expect(typeof Row.Supported, Row.Name).toBe("boolean");

			expect(Row.Reason.length, Row.Name).toBeGreaterThan(0);
		}

		expect(Variants.HostingVariants["WASM"]!.Supported).toBe(false);

		expect(Variants.HostingVariants["WebWorker"]!.Supported).toBe(true);

		expect(Variants.HostingVariants["ServerChild"]!.Supported).toBe(true);

		expect(Variants.TransportVariants["Pipe"]!.Supported).toBe(true);

		expect(Variants.TransportVariants["Bridge"]!.Supported).toBe(true);

		expect(Variants.TransportVariants["InheritedSocket"]!.Supported).toBe(
			true,
		);

		expect(Variants.TransportVariants["MessagePort"]!.Supported).toBe(true);

		expect(Variants.TransportVariants["Stdio"]!.Supported).toBe(true);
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

		SetEnv("LandTransport", "Bridge");

		expect(Variants.ContentVariant()).toBe("Bridge");

		SetEnv("LandTransport", undefined);

		expect(
			Variants.ContentVariant({
				LAND_EXTHOST_CHILD: "1",
			} as NodeJS.ProcessEnv),
		).toBe("Child");

		expect(
			Variants.ContentVariant({
				LandTransport: "Bridge",
			} as NodeJS.ProcessEnv),
		).toBe("Bridge");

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

	it("variant tables derive from FeatureCore profiles and reject hand tables", async () => {
		ClearEnv();

		const Variants = await import("../Source/Configuration/Variants.js");

		const ExtensionHosts = [
			...new Set(
				ProfileNames.map(
					(Profile) => ProfileKind[Profile]!.ExtensionHost,
				),
			),
		].sort();

		for (const Host of ExtensionHosts) {
			const Rows = Object.values(Variants.HostingVariants).filter((Row) =>
				Row.ExtensionHost.includes(Host),
			);

			expect(Rows.length, Host).toBeGreaterThan(0);

			expect(
				Rows.some((Row) => Row.Supported),

				Host,
			).toBe(Host !== "GroveWASM");
		}

		for (const Profile of ProfileNames) {
			const RouteTransport = ProfileKind[Profile]!.Transport;

			const Row = Variants.TransportFor({
				Compile: [],

				ExtensionHost: "CocoonNode",

				Route: "R3",

				Shell: "Tauri",

				Transport: RouteTransport,

				Workbench: "Static",
			});

			expect(
				Object.hasOwn(Variants.TransportVariants, Row.Name),

				RouteTransport,
			).toBe(true);
		}

		expect(Variants.TransportVariants["Bridge"]).toBeDefined();

		const Source = (Name: string): string =>
			fs.readFileSync(
				path.join(Root, "Source/Configuration/Variants/Value", Name),

				"utf8",
			);

		expect(Source("HostingVariants.ts")).not.toContain(
			"const HostingVariants: Readonly<Record<string, HostingRow>> = {",
		);

		expect(Source("TransportVariants.ts")).not.toContain(
			"const TransportVariants: Readonly<Record<string, TransportRow>> = {",
		);

		expect(Source("Variants.ts")).not.toContain(
			"const Variants: Readonly<Record<VariantName, VariantRow>> = {",
		);

		expect(Source("HostingVariants.ts")).toContain(
			"FeatureCore/Runtime.js",
		);

		expect(Source("TransportVariants.ts")).toContain(
			"FeatureCore/Runtime.js",
		);

		expect(Source("Variants.ts")).toContain("BundleTarget.js");
	});

	it("bundle config points at the one BundlePlan owner", async () => {
		const { Variants } =
			await import("../Source/Configuration/Variants.js");

		for (const Name of [
			"Main",

			"Child",

			"Bridge",

			"Hooks",

			"Bundle",

			"Source",
		] as const) {
			expect(Variants[Name].Config).toBe("Configuration/BundlePlan.js");
		}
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

			"Configuration/BundlePlan.js",

			"RestBinary",

			"Bundle",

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

			"WASM",

			"InheritedSocket",

			"MessagePort",

			"Stdio",
		]) {
			expect(Script, Unsupported).toContain(Unsupported);
		}

		expect(Script).toContain("build_all_bundles");

		expect(Script).toContain('node Configuration/BundlePlan.js "$Name"');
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
		).toBe(true);

		expect(
			Variants.TransportFor({
				Compile: [],

				ExtensionHost: "WebWorker",

				Route: "R10",

				Shell: "Browser",

				Transport: "TauriIPC",

				Workbench: "Static",
			}).Name,
		).toBe("MessagePort");

		expect(
			Variants.HostingFor({
				Compile: [],

				ExtensionHost: "CocoonNode",

				Route: "R30",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Embedded",
			}).Name,
		).toBe("CocoonInProcess");

		expect(
			Variants.TransportFor({
				Compile: [],

				ExtensionHost: "CocoonNode",

				Route: "R30",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Embedded",
			}).Name,
		).toBe("Pipe");

		expect(
			Variants.HostingFor({
				Compile: [],

				ExtensionHost: "None",

				Route: "R31",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Embedded",
			}).Name,
		).toBe("None");

		expect(
			Variants.HostingFor({
				Compile: [],

				ExtensionHost: "GroveWASM",

				Route: "R6",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Static",
			}).Name,
		).toBe("WASM");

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
		).toBe("Pipe");

		expect(
			Variants.TransportFor({
				Compile: [],

				ExtensionHost: "WebWorker",

				Route: "R26",

				Shell: "Tauri",

				Transport: "TauriChannel",

				Workbench: "Static",
			}).Name,
		).toBe("MessagePort");

		SetEnv("LAND_EXTHOST_TRANSPORT", "Bridge");

		expect(Variants.TransportFor(Relay.RouteFromEnv()).Name).toBe("Bridge");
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

		expect((await import("../Source/Hooks/Debug.js")).Start()).toBeNull();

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

		expect((await import("../Source/Hooks/Telemetry.js")).Active()).toBe(
			false,
		);
	});

	it("HostingPlan maps implemented and retained hosting variants", async () => {
		ClearEnv();

		const Hosting =
			await import("../Source/Bootstrap/Implementation/Cocoon/Hosting.js");

		expect(Hosting.HostingPlan("CocoonInProcess")).toMatchObject({
			Mode: "InProcess",

			Name: "CocoonInProcess",

			Supported: true,
		});

		expect(Hosting.HostingPlan("CocoonChild")).toMatchObject({
			Mode: "Child",

			Supported: true,
		});

		expect(Hosting.HostingPlan("ServerChild")).toMatchObject({
			Mode: "External",

			Supported: true,
		});

		expect(
			Hosting.HostingPlan("ServerChild").Reason.length,
		).toBeGreaterThan(0);

		expect(Hosting.HostingPlan("None")).toMatchObject({
			Mode: "None",

			Supported: true,
		});

		expect(Hosting.HostingPlan("WebWorker")).toMatchObject({
			Mode: "Worker",

			Supported: true,
		});

		expect(Hosting.HostingPlan("WebWorker").Reason).toContain(
			"worker_threads",
		);

		expect(Hosting.HostingPlan("WebWorker")).toMatchObject({
			Entry: "BrowserExtensionHost",

			Transports: ["MessagePort"],
		});

		const SharedFeatures = (ExtensionHost: string): string[] => {
			const Profiles = ProfileNames.filter(
				(Profile) =>
					ProfileKind[Profile]?.ExtensionHost === ExtensionHost,
			);

			const First = ProfileFeatures[Profiles[0]!] ?? [];

			return First.filter((Feature) =>
				Profiles.every(
					(Profile) =>
						ProfileFeatures[Profile]?.includes(Feature) ?? false,
				),
			).sort();
		};

		expect(Hosting.HostingPlan("WebWorker").Features).toEqual(
			SharedFeatures("WebWorker"),
		);

		expect(Hosting.HostingPlan("CocoonInProcess").Features).toEqual(
			SharedFeatures("CocoonNode"),
		);

		expect(SharedFeatures("WebWorker").length).toBeGreaterThan(0);

		expect(SharedFeatures("CocoonNode").length).toBeGreaterThan(0);

		expect(Hosting.HostingPlan("UnknownHosting")).toMatchObject({
			Entry: "None",

			Features: [],

			Mode: "Unsupported",

			Supported: false,

			Transports: [],
		});

		expect(Hosting.HostingPlan("WASM")).toMatchObject({
			Mode: "Unsupported",

			Supported: false,
		});

		expect(Hosting.HostingPlan("WASM").Reason).toContain("Grove");

		expect(Hosting.HostingPlan("UnknownHosting").Mode).toBe("Unsupported");

		expect(Hosting.HostingPlan().Name).toBe("CocoonInProcess");

		SetEnv("LAND_EXTHOST_CHILD", "1");

		expect(Hosting.HostingPlan().Mode).toBe("Child");

		SetEnv("LAND_EXTHOST_CHILD", undefined);

		SetEnv("LandRoute", "R9");

		expect(Hosting.HostingPlan().Mode).toBe("InProcess");

		SetEnv("LandRoute", undefined);

		SetEnv("LandExtensionHost", "None");

		expect(Hosting.HostingPlan().Mode).toBe("None");

		SetEnv("LandExtensionHost", "ServerNode");

		expect(Hosting.HostingPlan().Mode).toBe("External");

		SetEnv("LandExtensionHost", "WebWorker");

		expect(Hosting.HostingPlan().Mode).toBe("Worker");
	});

	it("SocketSource and TransportPlan select transport", async () => {
		ClearEnv();

		const Socket = await import("../Source/Protocol/Socket.js");

		expect(Socket.TransportPlan("Pipe")).toMatchObject({
			Mode: "Listen",

			Supported: true,
		});

		expect(Socket.TransportPlan("Bridge")).toMatchObject({
			Mode: "Listen",

			Supported: true,
		});

		expect(Socket.TransportPlan("InheritedSocket")).toMatchObject({
			Mode: "InheritedFd",

			Supported: true,
		});

		expect(Socket.TransportPlan("MessagePort")).toMatchObject({
			Mode: "MessagePort",

			Supported: true,
		});

		expect(Socket.TransportPlan("Stdio")).toMatchObject({
			Mode: "Stdio",

			Supported: true,
		});

		expect(Socket.TransportPlan().Name).toBe("Pipe");

		expect(Socket.SocketSource().Mode).toBe("Listen");

		expect(typeof Socket.Inherited).toBe("function");

		SetEnv("LAND_EXTHOST_SOCKET", "/tmp/custom-exthost.sock");

		expect(Socket.SocketSource()).toEqual({
			Mode: "Listen",

			Pipe: "/tmp/custom-exthost.sock",
		});

		SetEnv("LAND_EXTHOST_SOCKET", undefined);

		SetEnv("LAND_EXTHOST_TRANSPORT", "InheritedSocket");

		expect(() => Socket.SocketSource()).toThrow(
			"Cocoon:Transport:InheritedSocket:MissingFd",
		);

		SetEnv("LAND_EXTHOST_FD", "3");

		expect(Socket.SocketSource()).toEqual({ Fd: 3, Mode: "InheritedFd" });

		SetEnv("LAND_EXTHOST_FD", "abc");

		expect(() => Socket.SocketSource()).toThrow(
			"Cocoon:Transport:InheritedSocket:InvalidFd:abc",
		);

		SetEnv("LAND_EXTHOST_FD", undefined);

		SetEnv("VSCODE_EXTHOST_FD", "7");

		expect(Socket.SocketSource()).toEqual({ Fd: 7, Mode: "InheritedFd" });

		SetEnv("VSCODE_EXTHOST_FD", undefined);

		SetEnv("LAND_EXTHOST_TRANSPORT", "MessagePort");

		expect(() => Socket.SocketSource()).toThrow(
			"Cocoon:Transport:MessagePort:NotSocket",
		);

		SetEnv("LAND_EXTHOST_TRANSPORT", "Stdio");

		expect(() => Socket.SocketSource()).toThrow(
			"Cocoon:Transport:Stdio:NotSocket",
		);

		SetEnv("LAND_EXTHOST_TRANSPORT", "Bridge");

		expect(Socket.SocketSource().Mode).toBe("Listen");
	});

	it("Smoke script covers variants, routes and receipt", () => {
		const Script = fs.readFileSync(
			path.join(Root, "Source/Smoke.mjs"),

			"utf8",
		);

		for (const Marker of [
			"prepublishOnly.sh",

			"LAND_COCOON_BUILD",

			"LAND_COCOON_VARIANT",

			"Target/receipts/Build.json",

			"Build/0.0.1",

			"--check",

			"LAND_SHIM_EXIT_AFTER_MS",

			"Test/Fixtures/Rest",

			"vanilla extension host started",

			"LAND_ACTIVATION_MARKER",

			"LAND_HANDSHAKE_MARKER",

			"LAND_PARITY_MARKER",

			"LAND_INIT_MARKER",

			"CheckParity",

			"RouteSmoke",

			"R1",

			"R2",

			"R3",

			"R4",

			"R5",

			"R33",

			"R10",

			"R30",

			"R31",

			"BuildBundle",

			"Main",

			"Child",

			"Bridge",

			"Hooks",
		]) {
			expect(Script, Marker).toContain(Marker);
		}

		expect(Script).not.toContain("../Rest/Target");

		const BuildScript = fs.readFileSync(
			path.join(Root, "Source/prepublishOnly.sh"),

			"utf8",
		);

		expect(BuildScript).toContain("clean_generated_declarations");

		expect(BuildScript).toContain("Configuration/Generated/*.d.ts");

		const Package = JSON.parse(
			fs.readFileSync(path.join(Root, "package.json"), "utf8"),
		);

		expect(Package.scripts.smoke).toBe("node Source/Smoke.mjs");

		expect(Package.scripts.gate).toBe(
			"pnpm run test && pnpm run type-check && pnpm run smoke",
		);
	});

	it("Lifecycle helpers, ProtocolEnvironment and packaging metadata", async () => {
		const Lifecycle =
			await import("../Source/Bootstrap/Implementation/Cocoon/Lifecycle.js");

		expect(Lifecycle.TerminationBudgetMs).toBe(5000);

		expect(Lifecycle.ExitCodeName(55)).toBe("VersionMismatch");

		expect(Lifecycle.ExitCodeName(81)).toBe("UnexpectedError");

		expect(Lifecycle.ExitCodeName(130)).toBe("Signal");

		expect(Lifecycle.ExitCodeName(1)).toBe("Unexpected");

		expect(
			Lifecycle.ReconnectionGraceMs({
				VSCODE_RECONNECTION_GRACE_TIME: "250",
			}),
		).toBe(250);

		expect(
			Lifecycle.ReconnectionGraceMs({
				VSCODE_RECONNECTION_GRACE_TIME: "-1",
			}),
		).toBe(0);

		let Gone = 0;

		const Stop = Lifecycle.WatchParent(
			4242,

			5,

			() => false,

			() => {
				Gone += 1;
			},
		);

		await new Promise((Resolve) => setTimeout(Resolve, 30));

		Stop();

		expect(Gone).toBe(1);

		expect(Lifecycle.WatchParent(0)).toBeTypeOf("function");

		const Port =
			await import("../Source/Bootstrap/Implementation/Cocoon/Port.js");

		expect(Port.ProtocolEnvironment.WillSendMessagePort).toBe(
			"VSCODE_WILL_SEND_MESSAGE_PORT",
		);

		expect(Port.ProtocolEnvironment.Enabled).toBe("1");

		const ResolveEntryFile = (
			await import("../Source/Bootstrap/Implementation/Cocoon/Entry/Function/ResolveEntryFile.js")
		).default;

		expect(
			fs.readFileSync(
				ResolveEntryFile("Worker/Entry/WorkerEntry.js"),

				"utf8",
			),
		).toContain("VSCODE_WILL_SEND_MESSAGE_PORT");

		const StdioEntryText = fs.readFileSync(
			ResolveEntryFile("Stdio/Entry/StdioChildEntry.js"),

			"utf8",
		);

		expect(StdioEntryText).toContain("VSCODE_PARENT_PID");

		expect(StdioEntryText).toContain('process.stdin.on("end"');

		const Package = JSON.parse(
			fs.readFileSync(path.join(Root, "package.json"), "utf8"),
		);

		expect(Package.type).toBe("module");

		expect(Package.engines.node).toBe(">=24");

		const FixturePackage = JSON.parse(
			fs.readFileSync(
				path.join(Root, "Test/Fixtures/Rest/package.json"),

				"utf8",
			),
		);

		expect(FixturePackage.type).toBe("module");

		expect(FixturePackage.main).toBe("./out/main.js");

		for (const Entry of [
			"Source",

			"Configuration",

			"Documentation",

			"README.md",

			"LICENSE",

			"Template.rs",
		]) {
			expect(Package.files).toContain(Entry);
		}
	});

	it("TerminateChild kills only after the termination budget", async () => {
		const Lifecycle =
			await import("../Source/Bootstrap/Implementation/Cocoon/Lifecycle.js");

		vi.useFakeTimers();

		try {
			let Kills = 0;

			let Signal: unknown;

			Lifecycle.TerminateChild({
				kill: (...Args: any[]) => {
					Kills += 1;

					Signal = Args[0];
				},

				once: () => {},
			});

			expect(Kills).toBe(0);

			vi.advanceTimersByTime(Lifecycle.TerminationBudgetMs - 1);

			expect(Kills).toBe(0);

			vi.advanceTimersByTime(1);

			expect(Kills).toBe(1);

			expect(Signal).toBe("SIGKILL");

			let Exited = false;

			let CleanKills = 0;

			Lifecycle.TerminateChild(
				{
					kill: () => {
						CleanKills += 1;
					},

					once: (_Event: string, Listener: () => void) => {
						Exited = true;

						Listener();
					},
				},

				100,
			);

			expect(Exited).toBe(true);

			vi.advanceTimersByTime(200);

			expect(CleanKills).toBe(0);
		} finally {
			vi.useRealTimers();
		}
	});

	it("variant campaign routes resolve to supported hosting and transport plans", async () => {
		const Hosting =
			await import("../Source/Bootstrap/Implementation/Cocoon/Hosting.js");

		const Socket = await import("../Source/Protocol/Socket.js");

		const Cases = [
			{
				Env: {
					LandCompile: "ExtensionHost",
					LandExtensionHost: "CocoonNode",
					LandRoute: "R33",
					LandShell: "Node",
					LandTransport: "WebSocketDirect",
					LandWorkbench: "None",
				},
				Hosting: "CocoonInProcess",
				HostingMode: "InProcess",
				Transport: "Stdio",
				TransportMode: "Stdio",
			},
			{
				Env: {
					LandCompile: "Static,ExtensionHost",
					LandExtensionHost: "CocoonNode",
					LandRoute: "R3",
					LandShell: "Tauri",
					LandTransport: "TauriIPC",
					LandWorkbench: "Static",
				},
				Hosting: "CocoonInProcess",
				HostingMode: "InProcess",
				Transport: "Pipe",
				TransportMode: "Listen",
			},
			{
				Env: {
					LandCompile: "IPC",
					LandExtensionHost: "CocoonNode",
					LandRoute: "R5",
					LandShell: "Tauri",
					LandTransport: "TauriChannel",
					LandWorkbench: "Bundled",
				},
				Hosting: "CocoonInProcess",
				HostingMode: "InProcess",
				Transport: "Pipe",
				TransportMode: "Listen",
			},
			{
				Env: {
					LandCompile: "Static,ExtensionHost",
					LandExtensionHost: "CocoonNode",
					LandRoute: "R30",
					LandShell: "Tauri",
					LandTransport: "TauriIPC",
					LandWorkbench: "Embedded",
				},
				Hosting: "CocoonInProcess",
				HostingMode: "InProcess",
				Transport: "Pipe",
				TransportMode: "Listen",
			},
			{
				Env: {
					LandCompile: "Static",
					LandExtensionHost: "None",
					LandRoute: "R31",
					LandShell: "Tauri",
					LandTransport: "TauriIPC",
					LandWorkbench: "Embedded",
				},
				Hosting: "None",
				HostingMode: "None",
				Transport: "Pipe",
				TransportMode: "Listen",
			},
			{
				Env: {
					LandCompile: "Static,ExtensionHostWorker",
					LandExtensionHost: "WebWorker",
					LandRoute: "R10",
					LandShell: "Tauri",
					LandTransport: "TauriIPC",
					LandWorkbench: "Static",
				},
				Hosting: "WebWorker",
				HostingMode: "Worker",
				Transport: "MessagePort",
				TransportMode: "MessagePort",
			},
		];

		for (const Row of Cases) {
			ClearEnv();

			for (const [Key, Value] of Object.entries(Row.Env)) {
				SetEnv(Key, Value);
			}

			const HostingPlan = Hosting.HostingPlan();

			expect(HostingPlan.Name, Row.Env.LandRoute).toBe(Row.Hosting);

			expect(HostingPlan.Mode, Row.Env.LandRoute).toBe(Row.HostingMode);

			expect(HostingPlan.Supported, Row.Env.LandRoute).toBe(true);

			const TransportPlan = Socket.TransportPlan();

			expect(TransportPlan.Name, Row.Env.LandRoute).toBe(Row.Transport);

			expect(TransportPlan.Mode, Row.Env.LandRoute).toBe(
				Row.TransportMode,
			);

			expect(TransportPlan.Supported, Row.Env.LandRoute).toBe(true);
		}

		ClearEnv();
	});

	it("RegisterBridge forwards Relay calls and ChildEnvironment is explicit", async () => {
		ClearEnv();

		const Bridge = await import("../Source/Bridge/MainContext.js");

		const { Classify, NewLedger, ReasonRules } =
			await import("../Source/Protocol/MainContext.js");

		const Registered = new Map<string, any>();

		const RPC = {
			set: (Identifier: string, Handler: any) =>
				Registered.set(Identifier, Handler),
		};

		const Calls: Array<[string, string, any[]]> = [];

		const Base = Classify("ExtHostLanguageFeaturesShape", "$provideHover");

		const RelayClassifier = (Name: string, Method: string) =>
			Name === "ExtHostLanguageFeaturesShape" &&
			Method === "$provideHover"
				? {
						...Base,
						Kind: "Relay" as const,
						Reason: `${ReasonRules.Relay}${Base.Surface}/$provideHover`,
					}
				: Classify(Name, Method);

		const Ledger = Bridge.RegisterBridge(
			RPC,

			{
				ExtHostLanguageFeaturesShape: "ExtHostLanguageFeaturesShape",

				MainThreadCommandsShape: "MainThreadCommandsShape",
			},

			NewLedger(),

			(Surface: string, Method: string, Arguments: any[]) => {
				Calls.push([Surface, Method, Arguments]);

				return Promise.resolve("bridged");
			},

			undefined,

			RelayClassifier,
		);

		await expect(
			Registered.get("ExtHostLanguageFeaturesShape").$provideHover(1, {}),
		).resolves.toBe("bridged");

		expect(Calls).toEqual([
			[
				"ExtHostRPC/ExtHostLanguageFeaturesShape",

				"$provideHover",

				[1, {}],
			],
		]);

		// Negative control: a stock-owned AwaitRenderer row is refused without
		// a renderer relay sink and never invokes the Relay hook.
		await expect(
			Registered.get("MainThreadCommandsShape").$executeCommand("cmd"),
		).rejects.toMatchObject({
			code: "common.transport.unavailable",

			message:
				"Cocoon:ReplyRouting:NoRendererSink:ExtHostRPC/MainThreadCommandsShape/$executeCommand",
		});

		expect(Calls).toEqual([
			[
				"ExtHostRPC/ExtHostLanguageFeaturesShape",

				"$provideHover",

				[1, {}],
			],
		]);

		expect(Ledger.Relay).toBe(2);

		const Child =
			await import("../Source/Bootstrap/Implementation/Cocoon/Child.js");

		expect(typeof Child.RunChild).toBe("function");

		expect(Child.ChildEnvironment("/tmp/out", 4242)).toEqual({
			LAND_VSCODE_OUT: "/tmp/out",

			VSCODE_EXTHOST_IPC_HOOK:
				process.env["VSCODE_EXTHOST_IPC_HOOK"] ?? "",

			VSCODE_PARENT_PID: "4242",

			_VSCODE_FILE_ROOT: "/tmp/out",
		});
	});

	it("worker and stdio entries are real modules with MessagePort shims", async () => {
		const ResolveEntryFile = (
			await import("../Source/Bootstrap/Implementation/Cocoon/Entry/Function/ResolveEntryFile.js")
		).default;

		const Read = (Relative: string) =>
			fs.readFileSync(ResolveEntryFile(Relative), "utf8");

		const WorkerText = Read("Worker/Entry/WorkerEntry.js");

		for (const Marker of [
			"process.parentPort",

			"VSCODE_WILL_SEND_MESSAGE_PORT",

			"extensionHostProcess.js",

			"parentPort",

			"ports: [Wrapped]",
		]) {
			expect(WorkerText, Marker).toContain(Marker);
		}

		const BrowserWorkerText = Read("Worker/Entry/BrowserWorkerEntry.js");

		for (const Marker of [
			"extensionHostWorker.js",

			"XMLHttpRequest",

			"VSCODE_WILL_SEND_MESSAGE_PORT",

			"parentPort",

			"Scope.onmessage",
		]) {
			expect(BrowserWorkerText, Marker).toContain(Marker);
		}

		const StdioText = Read("Stdio/Entry/StdioChildEntry.js");

		for (const Marker of [
			"process.parentPort",

			"VSCODE_WILL_SEND_MESSAGE_PORT",

			"extensionHostProcess.js",

			"readUInt32BE",

			"writeUInt32BE",

			"WriteFrame",
		]) {
			expect(StdioText, Marker).toContain(Marker);
		}

		for (const Runner of [
			"Worker/Function/RunWorker.ts",

			"Worker/Function/RunBrowserWorker.ts",

			"Stdio/Function/RunStdio.ts",
		]) {
			const RunnerText = fs.readFileSync(
				path.join(
					Root,

					"Source/Bootstrap/Implementation/Cocoon",

					Runner,
				),

				"utf8",
			);

			expect(RunnerText, Runner).not.toContain("eval: true");

			expect(RunnerText, Runner).not.toContain("--input-type=module");
		}
	});

	it("RunWorker hosts a dummy extension host over MessagePort", async () => {
		ClearEnv();

		const Dir = fs.mkdtempSync(path.join(os.tmpdir(), "cocoon-worker-"));

		const Entry = path.join(
			Dir,

			"vs/workbench/api/node/extensionHostProcess.js",
		);

		fs.mkdirSync(path.dirname(Entry), { recursive: true });

		fs.writeFileSync(
			Entry,

			`const PortPromise = new Promise((Resolve) => {
	process.parentPort.on("message", (Event) => Resolve(Event.ports[0]));
});
PortPromise.then((Port) => {
	Port.on("message", (Event) => {
		const Text = Buffer.from(Event.data).toString("utf8");
		if (Text.startsWith("{")) {
			Port.postMessage(new Uint8Array([1]));
		} else if (Text === "ping") {
			Port.postMessage(Buffer.from("pong"));
		}
	});
	Port.postMessage(new Uint8Array([2]));
	Port.start();
});
`,

			"utf8",
		);

		const Worker =
			await import("../Source/Bootstrap/Implementation/Cocoon/Worker.js");

		const StubLoad = async (_Out: string, Relative: string) => {
			if (Relative.includes("buffer.js")) {
				return {
					VSBuffer: {
						fromString: (Value: string) => ({
							buffer: Buffer.from(Value),
						}),

						wrap: (Value: any) => ({ buffer: Buffer.from(Value) }),
					},
				};
			}

			if (Relative.includes("rpcProtocol.js")) {
				return {
					RPCProtocol: class {
						MP: any;

						Got: string[] = [];

						constructor(MP: any) {
							this.MP = MP;

							MP.onMessage((Message: any) => {
								this.Got.push(
									Buffer.from(Message.buffer).toString(
										"utf8",
									),
								);
							});
						}
					},
				};
			}

			if (Relative.includes("extHost.protocol.js")) {
				return {
					ExtHostContext: { ExtHostWorkspace: "w" },

					MainContext: { MainThreadCommandsShape: "id" },
				};
			}

			if (Relative.includes("extensionHostProtocol.js")) {
				const MessageType = { Initialized: 0, Ready: 1, Terminate: 2 };

				const Byte = (Type: number) =>
					Type === MessageType.Ready
						? 2
						: Type === MessageType.Initialized
							? 1
							: 3;

				return {
					MessageType,

					isMessageOfType: (Message: any, Type: number) =>
						Message.buffer[0] === Byte(Type),
				};
			}

			throw new Error(`unexpected Load: ${Relative}`);
		};

		let Started: (RPC: any) => void = () => {};

		const Ready = new Promise<any>((Resolve) => {
			Started = Resolve;
		});

		const Running = Worker.RunWorker({
			InitData: { commit: "test" },

			Load: StubLoad,

			Out: Dir,

			Start: (RPC: any) => {
				Started(RPC);
			},
		});

		const RPC: any = await Ready;

		RPC.MP.send({ buffer: Buffer.from("ping") });

		for (
			let Attempt = 0;
			Attempt < 200 && RPC.Got.length === 0;
			Attempt++
		) {
			await new Promise((Resolve) => setTimeout(Resolve, 10));
		}

		expect(RPC.Got).toContain("pong");

		(await Running)();

		fs.rmSync(Dir, { force: true, recursive: true });
	});

	it("ResolveWorkerEntry prefers the upstream browser worker original when present", async () => {
		ClearEnv();

		const Worker =
			await import("../Source/Bootstrap/Implementation/Cocoon/Worker.js");

		const Dir = fs.mkdtempSync(
			path.join(os.tmpdir(), "cocoon-worker-entry-"),
		);

		try {
			expect(Worker.ResolveWorkerEntry(Dir)).toEqual({
				Kind: "Node",

				Present: false,

				Relative: "vs/workbench/api/node/extensionHostProcess.js",
			});

			const NodeEntry = path.join(
				Dir,

				"vs/workbench/api/node/extensionHostProcess.js",
			);

			fs.mkdirSync(path.dirname(NodeEntry), { recursive: true });

			fs.writeFileSync(NodeEntry, "export {};\n", "utf8");

			expect(Worker.ResolveWorkerEntry(Dir)).toEqual({
				Kind: "Node",

				Present: true,

				Relative: "vs/workbench/api/node/extensionHostProcess.js",
			});

			const BrowserEntry = path.join(
				Dir,

				"vs/workbench/api/worker/extensionHostWorker.js",
			);

			fs.mkdirSync(path.dirname(BrowserEntry), { recursive: true });

			fs.writeFileSync(
				BrowserEntry,

				"export function create() { return { onmessage() {} }; }\n",

				"utf8",
			);

			expect(Worker.ResolveWorkerEntry(Dir)).toEqual({
				Kind: "Browser",

				Present: true,

				Relative: "vs/workbench/api/worker/extensionHostWorker.js",
			});
		} finally {
			fs.rmSync(Dir, { force: true, recursive: true });
		}
	});

	it("RunWorker hosts a dummy browser extension-host worker over MessagePort with ArrayBuffer messages", async () => {
		ClearEnv();

		const Dir = fs.mkdtempSync(
			path.join(os.tmpdir(), "cocoon-browser-worker-"),
		);

		const Entry = path.join(
			Dir,

			"vs/workbench/api/worker/extensionHostWorker.js",
		);

		fs.mkdirSync(path.dirname(Entry), { recursive: true });

		fs.writeFileSync(
			Entry,

			`export function create() {
	return {
		onmessage(Message) {
			if (!Message || Message.type !== "vscode.init" || !(Message.data instanceof Map)) return;
			const Channel = new MessageChannel();
			postMessage(Channel.port2, [Channel.port2]);
			Channel.port1.on("message", (Data) => {
				// The real upstream extensionHostWorker.js ignores any message
				// whose data is not instanceof ArrayBuffer; reject Uint8Array /
				// Buffer transfers here so the host transport is pinned to the
				// exact wire shape the upstream worker accepts.
				if (!(Data instanceof ArrayBuffer)) {
					Channel.port1.postMessage(Buffer.from("not-array-buffer"));
					return;
				}
				const Bytes = new Uint8Array(Data);
				const Text = Buffer.from(Bytes).toString("utf8");
				if (Text.startsWith("{")) {
					Channel.port1.postMessage(new Uint8Array([1]));
				} else if (Text === "ping") {
					Channel.port1.postMessage(Buffer.from("pong"));
				}
			});
			Channel.port1.postMessage(new Uint8Array([2]));
			Channel.port1.start();
		},
	};
}
`,

			"utf8",
		);

		const Worker =
			await import("../Source/Bootstrap/Implementation/Cocoon/Worker.js");

		const StubLoad = async (_Out: string, Relative: string) => {
			if (Relative.includes("buffer.js")) {
				return {
					VSBuffer: {
						fromString: (Value: string) => ({
							buffer: Buffer.from(Value),
						}),

						wrap: (Value: any) => ({ buffer: Buffer.from(Value) }),
					},
				};
			}

			if (Relative.includes("rpcProtocol.js")) {
				return {
					RPCProtocol: class {
						MP: any;

						Got: string[] = [];

						constructor(MP: any) {
							this.MP = MP;

							MP.onMessage((Message: any) => {
								this.Got.push(
									Buffer.from(Message.buffer).toString(
										"utf8",
									),
								);
							});
						}
					},
				};
			}

			if (Relative.includes("extHost.protocol.js")) {
				return {
					ExtHostContext: { ExtHostWorkspace: "w" },

					MainContext: { MainThreadCommandsShape: "id" },
				};
			}

			if (Relative.includes("extensionHostProtocol.js")) {
				const MessageType = { Initialized: 0, Ready: 1, Terminate: 2 };

				const Byte = (Type: number) =>
					Type === MessageType.Ready
						? 2
						: Type === MessageType.Initialized
							? 1
							: 3;

				return {
					MessageType,

					isMessageOfType: (Message: any, Type: number) =>
						Message.buffer[0] === Byte(Type),
				};
			}

			throw new Error(`unexpected Load: ${Relative}`);
		};

		let Started: (RPC: any) => void = () => {};

		const Ready = new Promise<any>((Resolve) => {
			Started = Resolve;
		});

		const Running = Worker.RunWorker({
			InitData: { commit: "test" },

			Load: StubLoad,

			Out: Dir,

			Start: (RPC: any) => {
				Started(RPC);
			},
		});

		const RPC: any = await Ready;

		RPC.MP.send({ buffer: Buffer.from("ping") });

		for (
			let Attempt = 0;
			Attempt < 200 && RPC.Got.length === 0;
			Attempt++
		) {
			await new Promise((Resolve) => setTimeout(Resolve, 10));
		}

		expect(RPC.Got).toContain("pong");

		(await Running)();

		fs.rmSync(Dir, { force: true, recursive: true });
	});

	it("RunStdio frames a dummy extension host over stdio", async () => {
		ClearEnv();

		const Dir = fs.mkdtempSync(path.join(os.tmpdir(), "cocoon-stdio-"));

		const Entry = path.join(
			Dir,

			"vs/workbench/api/node/extensionHostProcess.js",
		);

		fs.mkdirSync(path.dirname(Entry), { recursive: true });

		fs.writeFileSync(
			Entry,

			`const PortPromise = new Promise((Resolve) => {
	process.parentPort.on("message", (Event) => Resolve(Event.ports[0]));
});
PortPromise.then((Port) => {
	Port.on("message", (Event) => {
		const Text = Buffer.from(Event.data).toString("utf8");
		if (Text.startsWith("{")) {
			Port.postMessage(new Uint8Array([1]));
		} else if (Text === "ping") {
			Port.postMessage(Buffer.from("pong"));
		}
	});
	Port.postMessage(new Uint8Array([2]));
	Port.start();
});
`,

			"utf8",
		);

		const Stdio =
			await import("../Source/Bootstrap/Implementation/Cocoon/Stdio.js");

		const StubLoad = async (_Out: string, Relative: string) => {
			if (Relative.includes("buffer.js")) {
				return {
					VSBuffer: {
						fromString: (Value: string) => ({
							buffer: Buffer.from(Value),
						}),

						wrap: (Value: any) => ({ buffer: Buffer.from(Value) }),
					},
				};
			}

			if (Relative.includes("rpcProtocol.js")) {
				return {
					RPCProtocol: class {
						MP: any;

						Got: string[] = [];

						constructor(MP: any) {
							this.MP = MP;

							MP.onMessage((Message: any) => {
								this.Got.push(
									Buffer.from(Message.buffer).toString(
										"utf8",
									),
								);
							});
						}
					},
				};
			}

			if (Relative.includes("extHost.protocol.js")) {
				return {
					ExtHostContext: { ExtHostWorkspace: "w" },

					MainContext: { MainThreadCommandsShape: "id" },
				};
			}

			if (Relative.includes("extensionHostProtocol.js")) {
				const MessageType = { Initialized: 0, Ready: 1, Terminate: 2 };

				const Byte = (Type: number) =>
					Type === MessageType.Ready
						? 2
						: Type === MessageType.Initialized
							? 1
							: 3;

				return {
					MessageType,

					isMessageOfType: (Message: any, Type: number) =>
						Message.buffer[0] === Byte(Type),
				};
			}

			throw new Error(`unexpected Load: ${Relative}`);
		};

		let Started: (RPC: any) => void = () => {};

		const Ready = new Promise<any>((Resolve) => {
			Started = Resolve;
		});

		const Running = Stdio.RunStdio({
			InitData: { commit: "test" },

			Load: StubLoad,

			Out: Dir,

			Start: (RPC: any) => {
				Started(RPC);
			},
		});

		const RPC: any = await Ready;

		RPC.MP.send({ buffer: Buffer.from("ping") });

		for (
			let Attempt = 0;
			Attempt < 200 && RPC.Got.length === 0;
			Attempt++
		) {
			await new Promise((Resolve) => setTimeout(Resolve, 10));
		}

		expect(RPC.Got).toContain("pong");

		(await Running)();

		fs.rmSync(Dir, { force: true, recursive: true });
	});

	it("RunPort closes a stalled handshake after TimeoutMs", async () => {
		ClearEnv();

		const Port =
			await import("../Source/Bootstrap/Implementation/Cocoon/Port.js");

		let Closed = 0;

		const Close = await Port.RunPort({
			InitData: { commit: "test" },

			Load: async (_Out: string, Relative: string) => {
				if (Relative.includes("buffer.js")) {
					return {
						VSBuffer: {
							fromString: (Value: string) => ({
								buffer: Buffer.from(Value),
							}),

							wrap: (Value: any) => ({
								buffer: Buffer.from(Value),
							}),
						},
					};
				}

				if (Relative.includes("rpcProtocol.js")) {
					return { RPCProtocol: class {} };
				}

				if (Relative.includes("extHost.protocol.js")) {
					return { ExtHostContext: {}, MainContext: {} };
				}

				if (Relative.includes("extensionHostProtocol.js")) {
					return {
						MessageType: { Initialized: 0, Ready: 1 },

						isMessageOfType: () => false,
					};
				}

				throw new Error(`unexpected Load: ${Relative}`);
			},

			Out: "/tmp/cocoon-port-timeout",

			Port: {
				Close: () => {
					Closed += 1;
				},

				Send: () => {},

				onMessage: () => {},
			},

			Start: () => {},

			TimeoutMs: 20,
		});

		await new Promise((Resolve) => setTimeout(Resolve, 60));

		expect(Closed).toBe(1);

		Close();

		expect(Closed).toBe(1);
	});
});
