/**
 * # Cocoon/Test/RouteParity.test.ts: Vine/Mountain route policy parity gate.
 *
 * @module Test/RouteParity
 *
 * ## Contract
 *
 * - `RoutePolicies mirror Vine Route::ROUTES exactly`: reads the sibling
 *   `Land/Element/Vine/Configuration/Source/Route/Table/Routes.rs` `Const`
 *   table and asserts
 *   every `(name, policy)` row exists in Cocoon `RoutePolicies` in the same
 *   order with the same `Transport`/`RequireToken`/`TLS`/`LoopbackOnly` fields.
 * - `ProfilePresets and Overlays mirror Vine and Mountain tables`: reads the
 *   Common-owned `Domain::Route` `Profiles.rs`/`Overlays.rs` that Vine and
 *   Mountain re-export and asserts every row is preserved (39 rows, including
 *   `oxc-bundle`/`swc-bundle`); `RouteFromEnv` maps
 *   `LandProfile` through the table (unknown profile kept raw) and `LandRoute`
 *   wins over `LandProfile`.
 * - `MountainPresets and route branches mirror Mountain Route.rs`: reads the
 *   Common-owned `Domain::Route/Presets.rs` `Const` table (re-exported by
 *   Mountain's `Route::Table`) and asserts exact equality with Cocoon
 *   `MountainPresets`; asserts
 *   R1/R2/R3/R4/R5/R33 branch outcomes (`ServerBranch`, `SpawnsCocoon`,
 *   `UsesShims`, `UsesLocalhost`, `UsesChannelServer`, `OpensWindow`) and
 *   policies (`Disabled` for R1/R2/R4, `Loopback` for R3/R5/R33, `Bridge` for
 *   R24, `Remote` for R12/R20/R28/R38).
 * - `every generated Water combination maps to the expected policy`: all 120
 *   valid combinations map through `PolicyOf` and parse back through
 *   `RouteFromEnv` with the same dimensions.
 * - `MUST` read the actual sibling Rust sources, never a copied table.
 *
 * ## Limits
 *
 * - Reads `Route.rs` text with regexes for the declared tables; it does not
 *   compile the Rust crates.
 * - If the sibling files are absent (standalone Cocoon checkout), the tests
 *   fail rather than skip.
 */

import fs from "node:fs";

import path from "node:path";

import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

const Here = path.dirname(fileURLToPath(import.meta.url));

const Root = path.resolve(Here, "..");

const VineTable = (Name: string): string =>
	path.resolve(
		Root,

		`../Vine/Configuration/Source/Route/Table/${Name}.rs`,
	);

const CommonRouteTable = (Name: string): string =>
	path.resolve(
		Root,

		`../Common/Configuration/Source/Domain/Route/${Name}.rs`,
	);

const GeneratedRoute = path.resolve(
	Root,

	"../Mountain/Configuration/Generated/Water/Route.rs",
);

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

/** Extracts one Rust `pub const NAME ... = &[ ... ];` block body. */
function Block(Source: string, Name: string): string {

	const Start = Source.indexOf(`pub const ${Name}`);

	if (Start < 0) throw new Error(`missing block: ${Name}`);

	const End = Source.indexOf("];", Start);

	if (End < 0) throw new Error(`unterminated block: ${Name}`);

	return Source.slice(Start, End);
}

/** Parses `("name", Policy)` rows, including qualified `Policy::<Name>::Const` paths. */
function Pairs(Text: string): Array<[string, string]> {

	const Rows: Array<[string, string]> = [];

	for (const Match of Text.matchAll(
		/\(\s*"([^"]+)"\s*,\s*(?:Policy::)?([A-Za-z_][A-Za-z0-9_]*)(?:::Const)?\s*,?\s*\)/g,
	)) {
		Rows.push([Match[1]!, Match[2]!]);
	}

	return Rows;
}

/** Parses `("name", "value")` string rows. */
function StringPairs(Text: string): Array<[string, string]> {

	const Rows: Array<[string, string]> = [];

	for (const Match of Text.matchAll(
		/\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,?\s*\)/g,
	)) {
		Rows.push([Match[1]!, Match[2]!]);
	}

	return Rows;
}

/** Parses `("name", Some("preset")|None)` overlay rows. */
function OverlayRows(Text: string): Array<[string, string | null]> {

	const Rows: Array<[string, string | null]> = [];

	for (const Match of Text.matchAll(
		/\(\s*"([^"]+)"\s*,\s*(None|Some\("([^"]+)"\))\s*,?\s*\)/g,
	)) {
		Rows.push([Match[1]!, Match[3] ?? null]);
	}

	return Rows;
}

/** Parses Mountain `PRESETS` 6-tuple rows. */
function PresetRows(Text: string): Array<string[]> {

	const Rows: string[][] = [];

	for (const Match of Text.matchAll(
		/\(\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,\s*"([^"]+)"\s*,?\s*\)/g,
	)) {
		Rows.push([
			Match[1]!,

			Match[2]!,

			Match[3]!,

			Match[4]!,

			Match[5]!,

			Match[6]!,
		]);
	}

	return Rows;
}

describe("Route policy parity", () => {
	it("RoutePolicies mirror Vine Route::ROUTES exactly", async () => {
		const Route = await import("../Source/Configuration/Route.js");

		const RustRows = Pairs(
			Block(fs.readFileSync(VineTable("Routes"), "utf8"), "Const"),
		);

		expect(RustRows.length).toBeGreaterThan(60);

		const PolicyMap: Record<string, any> = {
			BridgePolicy: Route.BridgePolicy,

			DisabledPolicy: Route.DisabledPolicy,

			LoopbackPolicy: Route.LoopbackPolicy,

			RemotePolicy: Route.RemotePolicy,
		};

		expect(Route.RoutePolicies.length).toBe(RustRows.length);

		for (let Index = 0; Index < RustRows.length; Index++) {
			const [Name, PolicyName] = RustRows[Index]!;

			const [ActualName, ActualPolicy] = Route.RoutePolicies[Index]!;

			expect(ActualName, `row ${Index}`).toBe(Name);

			expect(ActualPolicy, `${Name} policy`).toEqual(
				PolicyMap[PolicyName],
			);
		}
	});

	it("ProfilePresets and Overlays mirror Vine and Mountain tables", async () => {
		const Route = await import("../Source/Configuration/Route.js");

		const VineProfiles = StringPairs(
			Block(
				fs.readFileSync(CommonRouteTable("Profiles"), "utf8"),

				"Const",
			),
		);

		const MountainProfiles = StringPairs(
			Block(
				fs.readFileSync(CommonRouteTable("Profiles"), "utf8"),

				"Const",
			),
		);

		const VineNames = new Set(VineProfiles.map(([Name]) => Name));

		const MountainNames = new Set(MountainProfiles.map(([Name]) => Name));

		expect(
			Route.ProfilePresets.filter(([Name]: any) => VineNames.has(Name)),
		).toEqual(VineProfiles);

		expect(
			Route.ProfilePresets.filter(([Name]: any) =>
				MountainNames.has(Name),
			),
		).toEqual(MountainProfiles);

		expect(
			new Set(Route.ProfilePresets.map(([Name]: any) => Name)).size,
		).toBe(new Set([...VineNames, ...MountainNames]).size);

		expect(Route.ProfilePresets).toHaveLength(39);

		const VineOverlays = OverlayRows(
			Block(
				fs.readFileSync(CommonRouteTable("Overlays"), "utf8"),

				"Const",
			),
		);

		const MountainOverlays = OverlayRows(
			Block(
				fs.readFileSync(CommonRouteTable("Overlays"), "utf8"),

				"Const",
			),
		);

		expect(Route.Overlays).toEqual(VineOverlays);

		expect(Route.Overlays).toEqual(MountainOverlays);

		expect(Route.Overlays).toHaveLength(13);

		expect(Route.PresetOfProfile("debug-ipc")).toBe("IPC");

		expect(Route.ProfilePolicy("debug-ipc")?.Transport).toBe("Loopback");

		expect(Route.ProfilePolicy("web-browser")?.Transport).toBe("Disabled");

		expect(Route.OverlayPolicy("Bundled")?.Transport).toBe("Loopback");

		expect(Route.OverlayPolicy("Telemetry")).toBeUndefined();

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

	it("MountainPresets and route branches mirror Mountain Route.rs", async () => {
		const Route = await import("../Source/Configuration/Route.js");

		const Rows = PresetRows(
			Block(
				fs.readFileSync(CommonRouteTable("Presets"), "utf8"),

				"Const",
			),
		);

		expect(Rows).toHaveLength(23);

		expect(
			Route.MountainPresets.map((Row: any) => [
				Row.Name,

				Row.Shell,

				Row.Workbench,

				Row.ExtensionHost,

				Row.Transport,

				Row.Compile.join(","),
			]),
		).toEqual(Rows);

		const R1 = Route.PresetRecord("Server")!;

		expect(Route.ServerBranch(R1)).toBe(true);

		expect(Route.SpawnsCocoon(R1)).toBe(false);

		expect(Route.UsesShims(R1)).toBe(false);

		expect(Route.UsesLocalhost(R1)).toBe(false);

		expect(Route.UsesChannelServer(R1)).toBe(false);

		expect(Route.PolicyByName("R1")?.Transport).toBe("Disabled");

		const R2 = Route.PresetRecord("ServerBrowser")!;

		expect(Route.ServerBranch(R2)).toBe(true);

		expect(Route.SpawnsCocoon(R2)).toBe(false);

		expect(Route.UsesChannelServer(R2)).toBe(false);

		expect(Route.PolicyByName("R2")?.Transport).toBe("Disabled");

		const R3 = Route.PresetRecord("Sidecar")!;

		expect(Route.SpawnsCocoon(R3)).toBe(true);

		expect(Route.UsesShims(R3)).toBe(true);

		expect(Route.UsesLocalhost(R3)).toBe(true);

		expect(Route.UsesChannelServer(R3)).toBe(true);

		expect(Route.PolicyByName("R3")?.Transport).toBe("Loopback");

		const R4 = Route.PresetRecord("Static")!;

		expect(Route.SpawnsCocoon(R4)).toBe(false);

		expect(Route.UsesShims(R4)).toBe(true);

		expect(Route.UsesChannelServer(R4)).toBe(true);

		expect(Route.PolicyByName("R4")?.Transport).toBe("Disabled");

		const R5 = Route.PresetRecord("IPC")!;

		expect(Route.SpawnsCocoon(R5)).toBe(true);

		expect(Route.UsesShims(R5)).toBe(true);

		expect(Route.UsesLocalhost(R5)).toBe(true);

		expect(Route.UsesChannelServer(R5)).toBe(true);

		expect(Route.PolicyByName("R5")?.Transport).toBe("Loopback");

		const R33 = Route.PresetRecord("Headless")!;

		expect(Route.SpawnsCocoon(R33)).toBe(true);

		expect(Route.UsesShims(R33)).toBe(false);

		expect(Route.UsesLocalhost(R33)).toBe(false);

		expect(Route.UsesChannelServer(R33)).toBe(false);

		expect(Route.OpensWindow(R33)).toBe(false);

		expect(Route.PolicyByName("R33")?.Transport).toBe("Loopback");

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

		expect(Route.PolicyByName("Grove")?.Transport).toBe("Disabled");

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

		expect(Route.PolicyByName("GroveWeb")?.Transport).toBe("Disabled");

		expect(Route.SpawnsCocoon(GroveWeb)).toBe(false);

		expect(Route.UsesLocalhost(GroveWeb)).toBe(false);

		expect(Route.OpensWindow(GroveWeb)).toBe(false);

		expect(Route.OpensWindow(Route.PresetRecord("ServerBrowser")!)).toBe(
			false,
		);

		expect(Route.UsesLocalhost(Route.PresetRecord("ServerBrowser")!)).toBe(
			false,
		);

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

		for (const Name of ["R12", "R20", "R28", "R38"]) {
			expect(Route.PolicyByName(Name)?.Transport, Name).toBe("Remote");

			expect(Route.PolicyByName(Name)?.TLS, Name).toBe("Required");
		}

		expect(Route.PolicyByName("R24")?.Transport).toBe("Bridge");

		for (const Policy of [
			Route.LoopbackPolicy,

			Route.BridgePolicy,

			Route.DisabledPolicy,
		]) {
			expect(Route.AllowsPeer(Policy, "10.0.0.5")).toBe(false);

			expect(Route.AllowsPeer(Policy, "127.0.0.1")).toBe(true);
		}

		expect(Route.AllowsPeer(Route.RemotePolicy, "10.0.0.5")).toBe(true);

		expect(Route.AllowsPeer(Route.RemotePolicy, "::1")).toBe(true);

		// Only a real loopback address counts: a hostname that merely starts
		// with `127.` must not bypass the non-loopback refusal.
		for (const Policy of [
			Route.LoopbackPolicy,

			Route.BridgePolicy,

			Route.DisabledPolicy,
		]) {
			expect(Route.AllowsPeer(Policy, "127.0.0.2")).toBe(true);

			expect(Route.AllowsPeer(Policy, "127.example.test")).toBe(false);

			expect(Route.AllowsPeer(Policy, "127.0.0.1.example.test")).toBe(
				false,
			);

			expect(Route.AllowsPeer(Policy, "127.0.0.256")).toBe(false);
		}
	});

	it("every generated Water combination maps to the expected policy", async () => {
		const Route = await import("../Source/Configuration/Route.js");

		const Blocks = fs
			.readFileSync(GeneratedRoute, "utf8")
			.split("\n    Row {")
			.slice(1)
			.map((Block) => Block.split("},")[0]!);

		const Field = (Block: string, Name: string): string =>
			new RegExp(`${Name}: "([^"]*)"`).exec(Block)?.[1] ?? "";

		let Seen = 0;

		let Web = 0;

		for (const Block of Blocks) {
			if (Field(Block, "Kind") !== "Combination") continue;

			Seen += 1;

			const Workbench = Field(Block, "Workbench");

			const ExtensionHost = Field(Block, "ExtensionHost");

			const Transport = Field(Block, "Transport");

			if (Transport === "VinegRPCWeb") Web += 1;

			const Expected =
				Workbench === "Server" ||
				[
					"None",
					"WebWorker",
					"ExtensionHostWorker",
					"GroveWASM",
				].includes(ExtensionHost)

					? Route.DisabledPolicy
					: Workbench === "RemoteWeb"
						? Route.RemotePolicy
						: Route.LoopbackPolicy;

			expect(
				Route.PolicyOf({
					Compile: [],

					ExtensionHost,

					Route: "Combination",

					Shell: Field(Block, "Shell"),

					Transport,

					Workbench,
				}),

				Field(Block, "ID"),
			).toEqual(Expected);

			expect(
				Route.RouteFromEnv({
					LandCompile: Field(Block, "Compile"),

					LandExtensionHost: Field(Block, "ExtensionHost"),

					LandShell: Field(Block, "Shell"),

					LandTransport: Field(Block, "Transport"),

					LandWorkbench: Field(Block, "Workbench"),
				}),

				Field(Block, "ID"),
			).toMatchObject({
				Compile: Field(Block, "Compile").split(",").filter(Boolean),

				ExtensionHost: Field(Block, "ExtensionHost"),

				Shell: Field(Block, "Shell"),

				Transport: Field(Block, "Transport"),

				Workbench: Field(Block, "Workbench"),
			});
		}

		expect(Seen).toBe(120);

		expect(Web).toBe(24);
	});
});
