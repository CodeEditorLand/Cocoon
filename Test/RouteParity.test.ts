/**
 * # Cocoon/Test/RouteParity.test.ts: route policy and branch behavior over generated projections.
 *
 * @module Test/RouteParity
 *
 * ## Contract
 *
 * - `RoutePolicies rows cover the generated flat map`: every row of the
 *   generated `RoutePolicies` map carries its `RoutePolicy:<Name>` notice id, a
 *   known policy object and the named `Body.Name` key; the canonical policy
 *   rows stay `Disabled` for `GroveWASM` names (the Vine gRPC relay is not in
 *   the route path, not host unavailability), `Loopback` for R3/R5/R33,
 *   `Bridge` for R24 and `Remote` with `TLS: "Required"` for R12/R20/R28/R38.
 * - `ProfilePresets and Overlays drive the profile/overlay functions`: every
 *   generated `ProfilePresets` row resolves through `PresetOfProfile` to its
 *   `Body.Preset`; every generated `Overlays` row exposes an optional
 *   `Body.Preset` (tier-only rows map to `undefined` in `OverlayPolicy`, rows
 *   with a preset map to that preset's policy); `RouteFromEnv` maps
 *   `LandProfile` through the map (unknown profile kept raw) and `LandRoute`
 *   wins over `LandProfile`.
 * - `MountainPresets drives PresetRecord and route branches`: every generated
 *   `MountainPresets` row resolves through `PresetRecord` to a `RouteRecord`
 *   carrying the same body dimensions; R1/R2/R3/R4/R5/R33 branch outcomes
 *   (`ServerBranch`, `SpawnsCocoon`, `UsesShims`, `UsesLocalhost`,
 *   `UsesChannelServer`, `OpensWindow`) and `AllowsPeer` behave as before.
 * - `PolicyOf infers policies for unnamed route combinations`: dimension
 *   inference maps `Workbench=Server` and
 *   `ExtensionHost=None|WebWorker|GroveWASM` to `Disabled`,
 *   `Workbench=RemoteWeb` to `Remote`, `Transport=Bridge` to `Bridge`, and
 *   everything else to `Loopback`; a named `RoutePolicies` row wins over
 *   inference; `RouteFromEnv` round-trips each representative combination.
 * - `MUST` assert behavior over generated projections, never parse sibling
 *   Rust route tables.
 *
 * ## Limits
 *
 * - Generated route projections must be refreshed through their owner
 *   (`Maintain Codegen Route`) before these tests run; no Rust crate is
 *   compiled here and no source-text parity is asserted (route freshness lives
 *   in the generated-projection owner).
 */

import { afterEach, describe, expect, it } from "vitest";

import * as Route from "../Source/Configuration/Route.js";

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

describe("Route policy over generated projections", () => {
	it("RoutePolicies rows cover the generated flat map and keep the relay policies", () => {
		const Rows = Object.values(Route.RoutePolicies);

		expect(Rows.length).toBeGreaterThan(0);

		const Policies = [
			Route.BridgePolicy,
			Route.DisabledPolicy,
			Route.LoopbackPolicy,
			Route.RemotePolicy,
		];

		for (const Row of Rows) {
			expect(Row.NoticeID, Row.Body.Name).toBe(`RoutePolicy:${Row.Body.Name}`);

			expect(Route.RoutePolicies[Row.Body.Name], Row.Body.Name).toBe(Row);

			expect(Policies, `${Row.Body.Name} policy`).toContain(Row.Body.Policy);
		}

		for (const Name of ["R1", "R2", "R4"]) {
			expect(Route.PolicyByName(Name)?.Transport, Name).toBe("Disabled");
		}

		for (const Name of ["R3", "R5", "R33"]) {
			expect(Route.PolicyByName(Name)?.Transport, Name).toBe("Loopback");
		}

		expect(Route.PolicyByName("R24")?.Transport).toBe("Bridge");

		for (const Name of ["R12", "R20", "R28", "R38"]) {
			expect(Route.PolicyByName(Name)?.Transport, Name).toBe("Remote");

			expect(Route.PolicyByName(Name)?.TLS, Name).toBe("Required");
		}

		// GroveWASM rows stay relay-disabled: `DisabledPolicy` means the Vine
		// gRPC relay is not in the route path (a GroveWASM route launches
		// Mountain's Grove sidecar via ExtensionHostGrove instead of Cocoon's
		// Node relay), not that the extension host is unavailable.
		for (const Name of ["R6", "R18", "Grove", "GroveWeb", "GroveWASM"]) {
			expect(Route.PolicyByName(Name)?.Transport, `${Name} relay`).toBe(
				"Disabled",
			);
		}
	});

	it("ProfilePresets and Overlays drive PresetOfProfile, OverlayPolicy and RouteFromEnv", () => {
		const Profiles = Object.values(Route.ProfilePresets);

		expect(Profiles.length).toBeGreaterThan(0);

		for (const Row of Profiles) {
			expect(
				Route.PresetOfProfile(Row.Body.Profile),
				Row.Body.Profile,
			).toBe(Row.Body.Preset);

			expect(Route.ProfilePresets[Row.Body.Profile], Row.Body.Profile).toBe(
				Row,
			);
		}

		const Overlays = Object.values(Route.Overlays);

		expect(Overlays.length).toBeGreaterThan(0);

		let TierOnly = 0;

		let PresetBearing = 0;

		for (const Row of Overlays) {
			expect(Route.Overlays[Row.Body.Name], Row.Body.Name).toBe(Row);

			if (Row.Body.Preset === undefined) {
				TierOnly++;

				expect(
					Route.OverlayPolicy(Row.Body.Name),
					`${Row.Body.Name} tier-only`,
				).toBeUndefined();
			} else {
				PresetBearing++;

				expect(
					Route.OverlayPolicy(Row.Body.Name),
					`${Row.Body.Name} preset ${Row.Body.Preset}`,
				).toEqual(Route.PolicyByName(Row.Body.Preset));
			}
		}

		expect(TierOnly, "tier-only overlays").toBeGreaterThan(0);

		expect(PresetBearing, "preset-bearing overlays").toBeGreaterThan(0);

		expect(Route.PresetOfProfile("debug-ipc")).toBe("IPC");

		expect(Route.ProfilePolicy("debug-ipc")?.Transport).toBe("Loopback");

		expect(Route.ProfilePolicy("web-browser")?.Transport).toBe("Disabled");

		expect(Route.OverlayPolicy("Bundled")?.Transport).toBe("Loopback");

		expect(Route.OverlayPolicy("Telemetry")).toBeUndefined();

		expect(Route.PresetOfProfile("no-such-profile")).toBeUndefined();

		expect(Route.OverlayPolicy("no-such-overlay")).toBeUndefined();

		SetEnv("LandRoute", undefined);

		SetEnv("LandProfile", "debug-ipc");

		expect(Route.RouteFromEnv().Route).toBe("IPC");

		SetEnv("LandProfile", "custom-profile");

		expect(Route.RouteFromEnv().Route).toBe("custom-profile");

		SetEnv("LandProfile", "debug-ipc");

		SetEnv("LandRoute", "R3");

		expect(Route.RouteFromEnv().Route).toBe("R3");

		SetEnv("LandRoute", undefined);

		SetEnv("LandProfile", undefined);
	});

	it("MountainPresets drives PresetRecord and route branches", async () => {
		const Presets = Object.values(Route.MountainPresets);

		expect(Presets.length).toBeGreaterThan(0);

		for (const Row of Presets) {
			expect(Route.MountainPresets[Row.Body.Name], Row.Body.Name).toBe(Row);

			expect(Route.PresetRecord(Row.Body.Name), Row.Body.Name).toEqual({
				Compile: Row.Body.Compile,

				ExtensionHost: Row.Body.ExtensionHost,

				Route: Row.Body.Name,

				Shell: Row.Body.Shell,

				Transport: Row.Body.Transport,

				Workbench: Row.Body.Workbench,
			});
		}

		expect(Route.PresetRecord("no-such-preset")).toBeUndefined();

		const R1 = Route.PresetRecord("Server")!;

		expect(Route.ServerBranch(R1)).toBe(true);

		expect(Route.SpawnsCocoon(R1)).toBe(false);

		expect(Route.UsesShims(R1)).toBe(false);

		expect(Route.UsesLocalhost(R1)).toBe(false);

		expect(Route.UsesChannelServer(R1)).toBe(false);

		const R2 = Route.PresetRecord("ServerBrowser")!;

		expect(Route.ServerBranch(R2)).toBe(true);

		expect(Route.SpawnsCocoon(R2)).toBe(false);

		expect(Route.UsesChannelServer(R2)).toBe(false);

		expect(Route.OpensWindow(R2)).toBe(false);

		expect(Route.UsesLocalhost(R2)).toBe(false);

		const R3 = Route.PresetRecord("Sidecar")!;

		expect(Route.SpawnsCocoon(R3)).toBe(true);

		expect(Route.UsesShims(R3)).toBe(true);

		expect(Route.UsesLocalhost(R3)).toBe(true);

		expect(Route.UsesChannelServer(R3)).toBe(true);

		const R4 = Route.PresetRecord("Static")!;

		expect(Route.SpawnsCocoon(R4)).toBe(false);

		expect(Route.UsesShims(R4)).toBe(true);

		expect(Route.UsesChannelServer(R4)).toBe(true);

		const R5 = Route.PresetRecord("IPC")!;

		expect(Route.SpawnsCocoon(R5)).toBe(true);

		expect(Route.UsesShims(R5)).toBe(true);

		expect(Route.UsesLocalhost(R5)).toBe(true);

		expect(Route.UsesChannelServer(R5)).toBe(true);

		const R33 = Route.PresetRecord("Headless")!;

		expect(Route.SpawnsCocoon(R33)).toBe(true);

		expect(Route.UsesShims(R33)).toBe(false);

		expect(Route.UsesLocalhost(R33)).toBe(false);

		expect(Route.UsesChannelServer(R33)).toBe(false);

		expect(Route.OpensWindow(R33)).toBe(false);

		const HeadlessWorker = Route.PresetRecord("HeadlessWorker")!;

		expect(HeadlessWorker).toEqual({
			Compile: ["Static", "ExtensionHostWorker"],

			ExtensionHost: "WebWorker",

			Route: "HeadlessWorker",

			Shell: "Node",

			Transport: "WebSocketDirect",

			Workbench: "None",
		});

		const Grove = Route.PresetRecord("Grove")!;

		expect(Grove).toEqual({
			Compile: ["Static", "ExtensionHost"],

			ExtensionHost: "GroveWASM",

			Route: "Grove",

			Shell: "Tauri",

			Transport: "TauriIPC",

			Workbench: "Static",
		});

		expect(Route.SpawnsCocoon(Grove)).toBe(false);

		expect(Route.UsesLocalhost(Grove)).toBe(true);

		expect(Route.OpensWindow(Grove)).toBe(true);

		const GroveWeb = Route.PresetRecord("GroveWeb")!;

		expect(GroveWeb).toEqual({
			Compile: ["Static", "ExtensionHost"],

			ExtensionHost: "GroveWASM",

			Route: "GroveWeb",

			Shell: "Browser",

			Transport: "WebSocketDirect",

			Workbench: "Bundled",
		});

		expect(Route.SpawnsCocoon(GroveWeb)).toBe(false);

		expect(Route.UsesLocalhost(GroveWeb)).toBe(false);

		expect(Route.OpensWindow(GroveWeb)).toBe(false);

		const Variants = await import("../Source/Configuration/Variants.js");

		expect(Variants.TransportFor(R5).Name).toBe("Pipe");

		expect(
			Variants.TransportFor({
				...R5,

				ExtensionHost: "WebWorker",
			}).Name,
		).toBe("MessagePort");

		expect(Variants.TransportFor(R33).Name).toBe("Stdio");

		expect(Variants.TransportFor(HeadlessWorker).Name).toBe("MessagePort");

		expect(Variants.HostingFor(HeadlessWorker).Name).toBe("WebWorker");

		expect(Variants.HostingFor(R5).Name).toBe("CocoonInProcess");

		expect(Variants.HostingFor(R33).Name).toBe("CocoonInProcess");

		expect(Variants.HostingFor(R4).Name).toBe("None");

		expect(Variants.HostingFor(R1).Name).toBe("ServerChild");

		for (const Policy of [
			Route.LoopbackPolicy,

			Route.BridgePolicy,

			Route.DisabledPolicy,
		]) {
			expect(Route.AllowsPeer(Policy, "10.0.0.5")).toBe(false);

			expect(Route.AllowsPeer(Policy, "127.0.0.1")).toBe(true);

			expect(Route.AllowsPeer(Policy, "127.0.0.2")).toBe(true);

			expect(Route.AllowsPeer(Policy, "127.example.test")).toBe(false);

			expect(Route.AllowsPeer(Policy, "127.0.0.1.example.test")).toBe(
				false,
			);

			expect(Route.AllowsPeer(Policy, "127.0.0.256")).toBe(false);
		}

		expect(Route.AllowsPeer(Route.RemotePolicy, "10.0.0.5")).toBe(true);

		expect(Route.AllowsPeer(Route.RemotePolicy, "::1")).toBe(true);
	});

	it("PolicyOf infers policies for unnamed route combinations and RouteFromEnv round-trips", () => {
		const Combinations: Array<{
			Compile: string;

			Expected: any;

			ExtensionHost: string;

			Shell: string;

			Transport: string;

			Workbench: string;
		}> = [
			{
				Compile: "Server",

				Expected: Route.DisabledPolicy,

				ExtensionHost: "ServerNode",

				Shell: "Node",

				Transport: "ServerWS",

				Workbench: "Server",
			},
			{
				Compile: "Static,ExtensionHost",

				Expected: Route.DisabledPolicy,

				ExtensionHost: "None",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Static",
			},
			{
				Compile: "Static,ExtensionHost",

				Expected: Route.DisabledPolicy,

				ExtensionHost: "WebWorker",

				Shell: "Node",

				Transport: "WebSocketDirect",

				Workbench: "Static",
			},
			{
				Compile: "Static,ExtensionHost",

				Expected: Route.DisabledPolicy,

				ExtensionHost: "GroveWASM",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Static",
			},
			{
				Compile: "Static",

				Expected: Route.RemotePolicy,

				ExtensionHost: "ServerNode",

				Shell: "Browser",

				Transport: "ServerWS",

				Workbench: "RemoteWeb",
			},
			{
				Compile: "Static,ExtensionHost",

				Expected: Route.BridgePolicy,

				ExtensionHost: "CocoonNode",

				Shell: "Tauri",

				Transport: "Bridge",

				Workbench: "Static",
			},
			{
				Compile: "Static,ExtensionHost",

				Expected: Route.LoopbackPolicy,

				ExtensionHost: "CocoonNode",

				Shell: "Tauri",

				Transport: "VinegRPC",

				Workbench: "Static",
			},
			{
				Compile: "ExtensionHost",

				Expected: Route.LoopbackPolicy,

				ExtensionHost: "CocoonNode",

				Shell: "Node",

				Transport: "WebSocketDirect",

				Workbench: "None",
			},
		];

		for (const Combination of Combinations) {
			const Label = `${Combination.Workbench}/${Combination.ExtensionHost}/${Combination.Transport}`;

			expect(
				Route.PolicyOf({
					Compile: Combination.Compile.split(","),

					ExtensionHost: Combination.ExtensionHost,

					Route: "Combination",

					Shell: Combination.Shell,

					Transport: Combination.Transport,

					Workbench: Combination.Workbench,
				}),

				Label,
			).toEqual(Combination.Expected);

			expect(
				Route.RouteFromEnv({
					LandCompile: Combination.Compile,

					LandExtensionHost: Combination.ExtensionHost,

					LandShell: Combination.Shell,

					LandTransport: Combination.Transport,

					LandWorkbench: Combination.Workbench,
				}),

				Label,
			).toMatchObject({
				Compile: Combination.Compile.split(","),

				ExtensionHost: Combination.ExtensionHost,

				Shell: Combination.Shell,

				Transport: Combination.Transport,

				Workbench: Combination.Workbench,
			});
		}

		// A named policy row wins over dimension inference.
		expect(
			Route.PolicyOf({
				Compile: ["Static"],

				ExtensionHost: "CocoonNode",

				Route: "R1",

				Shell: "Tauri",

				Transport: "TauriIPC",

				Workbench: "Static",
			}),
		).toEqual(Route.DisabledPolicy);
	});
});
