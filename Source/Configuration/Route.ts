/**
 * # Cocoon/Source/Configuration/Route.ts: route record and Vine policy mirror.
 *
 * @module Configuration/Route
 *
 * ## Contract
 *
 * - `RouteRecord`/`RelayPolicy`/`RelayTransport`/`RelayTLS`: the same route
 *   record and policy shape as Vine `Configuration/Source/Route.rs`.
 * - `RouteFromEnv(Env?)`: reads `LandRoute` (else `LandProfile` mapped through
 *   `ProfilePresets`, else `Sidecar`), `LandShell`, `LandWorkbench`,
 *   `LandExtensionHost`, `LandTransport` and `LandCompile` (Sidecar defaults:
 *   `Sidecar`, `Tauri`, `Static`, `CocoonNode`, `TauriIPC`,
 *   `Static,ExtensionHost`), mirroring Vine `Route::From_Env`; `Env` defaults
 *   to `process.env`.
 * - `RoutePolicies`: every Vine `Route::ROUTES` row (R1-R43, R24-NodeBridge/
 *   R24-RustParent, canonical presets and profile names) with its policy
 *   (`DisabledPolicy`, `LoopbackPolicy`, `BridgePolicy`, `RemotePolicy`);
 *   none is deleted.
 * - `ProfilePresets`/`Overlays`/`PresetOfProfile`/`ProfilePolicy`/
 *   `OverlayPolicy`: the 39 build profiles (37 Vine + Mountain's
 *   `oxc-bundle`/`swc-bundle`) and 13 `.env.Land.*` overlays
 *   mapped onto presets/policies (mirrors Vine `Route::PROFILES`/`OVERLAYS`).
 * - `MountainPresets`/`PresetRecord`/`ServerBranch`/`EmbeddedBranch`/
 *   `SpawnsCocoon`/`UsesShims`/`UsesLocalhost`/`OpensWindow`/
 *   `UsesChannelServer`: the 23 canonical Mountain presets and route branches
 *   (mirrors Mountain `Route::PRESETS` and branches).
 * - `PolicyOf(Record)`: named row first, else dimension inference
 *   (`Workbench=Server` or `ExtensionHost=None|WebWorker|GroveWASM` ->
 *   `Disabled`; `Workbench=RemoteWeb` -> `Remote`; `Transport=Bridge` ->
 *   `Bridge`; else `Loopback`).
 * - `PolicyFromEnv(Env?)`/`PolicyByName(Name)`.
 * - `AllowsPeer(Policy, Host)`: loopback always; non-loopback only for a
 *   `Remote` policy with `TLS: "Required"` and `!LoopbackOnly`.
 * - `TLSEnabled()`: `MOUNTAIN_ENABLE_TLS` (`1`/`true`/`yes`/`on`).
 *
 * ## Limits
 *
 * - Reads the route record from the environment only; it does not resolve
 *   profiles/overlays (Maintain `Build::Variant` owns those).
 * - Lives under `Source/Configuration/` so both the ESBuild configs (compiled
 *   to `Configuration/`) and `Source/Protocol/Relay.ts` share one owner.
 */

/** Environment variable enabling TLS on Vine servers/clients. */
export const TlsEnv = "MOUNTAIN_ENABLE_TLS";

/** Transport mode of one route policy (mirrors Vine `Route::Transport`). */
export type RelayTransport = "Disabled" | "Loopback" | "Bridge" | "Remote";

/** TLS requirement of one route policy (mirrors Vine `Route::TLS`). */
export type RelayTLS = "Optional" | "Required";

/** One resolved route record (mirrors Vine `Route::Record`). */
export interface RouteRecord {
	readonly Route: string;

	readonly Shell: string;

	readonly Workbench: string;

	readonly ExtensionHost: string;

	readonly Transport: string;

	readonly Compile: readonly string[];
}

/** Resolved transport and security policy for one route (mirrors `Route::Policy`). */
export interface RelayPolicy {
	readonly Transport: RelayTransport;

	readonly RequireToken: boolean;

	readonly TLS: RelayTLS;

	readonly LoopbackOnly: boolean;
}

/** Disabled policy: Vine gRPC is not in the route path. */
export const DisabledPolicy: RelayPolicy = {
	LoopbackOnly: true,

	RequireToken: true,

	TLS: "Optional",

	Transport: "Disabled",
};

/** Loopback policy: token required, TLS optional, loopback only. */
export const LoopbackPolicy: RelayPolicy = {
	LoopbackOnly: true,

	RequireToken: true,

	TLS: "Optional",

	Transport: "Loopback",
};

/** Bridge policy: generic envelope hop on loopback. */
export const BridgePolicy: RelayPolicy = {
	LoopbackOnly: true,

	RequireToken: true,

	TLS: "Optional",

	Transport: "Bridge",
};

/** Remote policy: non-loopback gRPC with token and TLS required. */
export const RemotePolicy: RelayPolicy = {
	LoopbackOnly: false,

	RequireToken: true,

	TLS: "Required",

	Transport: "Remote",
};

/** Every named route and its policy row (mirrors Vine `Route::ROUTES`). */
export const RoutePolicies: ReadonlyArray<readonly [string, RelayPolicy]> = [
	// R1/R2: pure Node server and Tauri + node server (ServerWS, no Vine).
	["R1", DisabledPolicy],

	["R2", DisabledPolicy],

	// R3: Tauri + static workbench + Cocoon node ext host.
	["R3", LoopbackPolicy],

	// R4: static workbench, no extension host.
	["R4", DisabledPolicy],

	// R5: Tauri IPC route.
	["R5", LoopbackPolicy],

	// R6: WASM extension host.
	["R6", DisabledPolicy],

	// R7: legacy Electron.
	["R7", LoopbackPolicy],

	// R8: browser with Sky shell.
	["R8", LoopbackPolicy],

	// R9: Cocoon in-process.
	["R9", LoopbackPolicy],

	// R10: WebWorker extension host.
	["R10", DisabledPolicy],

	// R11: local server proxied through Mountain (ServerWS).
	["R11", DisabledPolicy],

	// R12: remote vscode-server.
	["R12", RemotePolicy],

	// R13: node server + Sky shell.
	["R13", DisabledPolicy],

	// R14: bundled workbench + Cocoon child + TauriIPC + IPC compile.
	["R14", LoopbackPolicy],

	// R15: browser + standalone Cocoon over WebSocket.
	["R15", DisabledPolicy],

	// R16: multi-host extension hosts.
	["R16", LoopbackPolicy],

	// R17: server extension host + Tauri renderer transport.
	["R17", DisabledPolicy],

	// R18: Grove WASM in webview/worker.
	["R18", DisabledPolicy],

	// R19: static workbench, no ext host, no server.
	["R19", DisabledPolicy],

	// R20: remote/tunnel.
	["R20", RemotePolicy],

	// R21-R23: WebWorker routes.
	["R21", DisabledPolicy],

	["R22", DisabledPolicy],

	["R23", DisabledPolicy],

	// R24: Cocoon <-> Mountain hop, NodeBridge (Bridge) and Rust parent.
	["R24", BridgePolicy],

	["R24-NodeBridge", BridgePolicy],

	["R24-RustParent", LoopbackPolicy],

	// R25: legacy TauriEvents bridge.
	["R25", LoopbackPolicy],

	// R26: TauriChannel transport.
	["R26", LoopbackPolicy],

	// R27: server proxied.
	["R27", DisabledPolicy],

	// R28: remote extension host.
	["R28", RemotePolicy],

	// R29: server + external browser.
	["R29", DisabledPolicy],

	// R30/R31: embedded and minimal embedded.
	["R30", LoopbackPolicy],

	["R31", LoopbackPolicy],

	// R32: Cocoon in-process.
	["R32", LoopbackPolicy],

	// R33/R34: headless ext host and headless worker.
	["R33", LoopbackPolicy],

	["R34", DisabledPolicy],

	// R35-R37: multi-window, multi-workspace, multi-host.
	["R35", LoopbackPolicy],

	["R36", LoopbackPolicy],

	["R37", LoopbackPolicy],

	// R38: remote tunnel.
	["R38", RemotePolicy],

	// R39-R43: portable, offline/PWA, hot reload, smoke, minimal shell.
	["R39", LoopbackPolicy],

	["R40", LoopbackPolicy],

	["R41", LoopbackPolicy],

	["R42", LoopbackPolicy],

	["R43", DisabledPolicy],

	// Route profile names and canonical Mountain presets.
	["Server", DisabledPolicy],

	["ServerBrowser", DisabledPolicy],

	["ServerNode", DisabledPolicy],

	["Static", DisabledPolicy],

	["Sidecar", LoopbackPolicy],

	["Sky", LoopbackPolicy],

	["Bundled", LoopbackPolicy],

	["Embedded", LoopbackPolicy],

	["Electron", LoopbackPolicy],

	["Grove", DisabledPolicy],

	["GroveWeb", DisabledPolicy],

	["IPC", LoopbackPolicy],

	["Minimal", DisabledPolicy],

	["Worker", DisabledPolicy],

	["WorkerBrowser", DisabledPolicy],

	["VineGRPC", LoopbackPolicy],

	["VineGRPCWeb", LoopbackPolicy],

	["SkyVineGRPCWeb", LoopbackPolicy],

	["BundledVineGRPCWeb", LoopbackPolicy],

	["WorkerVineGRPCWeb", DisabledPolicy],

	["Remote", RemotePolicy],

	["NodeBridge", BridgePolicy],

	["RustParent", LoopbackPolicy],

	["Headless", LoopbackPolicy],

	["HeadlessWorker", DisabledPolicy],

	["MultiWindow", LoopbackPolicy],

	["MultiWorkspace", LoopbackPolicy],

	["MultiHost", LoopbackPolicy],

	["Portable", LoopbackPolicy],

	["Offline", LoopbackPolicy],

	["HotReload", LoopbackPolicy],

	["Smoke", LoopbackPolicy],

	["WebWorker", DisabledPolicy],

	["GroveWASM", DisabledPolicy],

	["InProcess", LoopbackPolicy],
];

/** Build profile -> route preset mapping (mirrors Vine `Route::PROFILES`). */
export const ProfilePresets: ReadonlyArray<readonly [string, string]> = [
	["bundler-preparation", "Bundled"],

	["debug", "Sidecar"],

	["debug-bundled-all", "Bundled"],

	["debug-browser-bundled", "WorkerBrowser"],

	["debug-electron", "Electron"],

	["debug-electron-bundled", "Electron"],

	["debug-mountain", "Sidecar"],

	["debug-sessions-bundled", "Bundled"],

	["debug-workbench-bundled", "Bundled"],

	["production", "Sidecar"],

	["release", "Sidecar"],

	["web-browser", "ServerBrowser"],

	["oxc-bundle", "Bundled"],

	["swc-bundle", "Bundled"],

	["debug-bundled", "Bundled"],

	["debug-embedded", "Embedded"],

	["debug-headless", "Headless"],

	["debug-ipc", "IPC"],

	["debug-minimal", "Minimal"],

	["debug-remote", "Remote"],

	["debug-server", "Server"],

	["debug-sidecar", "Sidecar"],

	["debug-sky", "Sky"],

	["debug-static", "Static"],

	["debug-vine-grpc", "VineGRPC"],

	["debug-vine-grpc-web", "VineGRPCWeb"],

	["debug-worker", "Worker"],

	["production-bundled", "Bundled"],

	["production-embedded", "Embedded"],

	["production-headless", "Headless"],

	["production-ipc", "IPC"],

	["production-minimal", "Minimal"],

	["production-remote", "Remote"],

	["production-server", "Server"],

	["production-sidecar", "Sidecar"],

	["production-sky", "Sky"],

	["production-worker", "Worker"],

	["release-embedded", "Embedded"],

	["release-ipc", "IPC"],
];

/** `.env.Land.*` overlays -> implied route preset (mirrors Vine `Route::OVERLAYS`). */
export const Overlays: ReadonlyArray<readonly [string, string | null]> = [
	["Bundled", "Bundled"],

	["Diagnostics", null],

	["Extensions", null],

	["Full", null],

	["Node", null],

	["NodeFirst", null],

	["PostHog", null],

	["Production", null],

	["Production.Node", null],

	["Production.Shim", null],

	["RustOnly", null],

	["Shim", null],

	["Telemetry", null],
];

/** Canonical Mountain route preset rows (mirrors Mountain `Route::PRESETS`). */
export const MountainPresets: ReadonlyArray<{
	readonly Name: string;

	readonly Shell: string;

	readonly Workbench: string;

	readonly ExtensionHost: string;

	readonly Transport: string;

	readonly Compile: readonly string[];
}> = [
	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Bundled",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Bundled",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "BundledVineGRPCWeb",

		Shell: "Tauri",

		Transport: "VineGRPCWeb",

		Workbench: "Bundled",
	},

	{
		Compile: ["Desktop"],

		ExtensionHost: "ServerNode",

		Name: "Electron",

		Shell: "Electron",

		Transport: "ElectronIPC",

		Workbench: "Desktop",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Embedded",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Embedded",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "GroveWASM",

		Name: "Grove",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "GroveWASM",

		Name: "GroveWeb",

		Shell: "Browser",

		Transport: "WebSocketDirect",

		Workbench: "Bundled",
	},

	{
		Compile: ["ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Headless",

		Shell: "Node",

		Transport: "WebSocketDirect",

		Workbench: "None",
	},

	{
		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "HeadlessWorker",

		Shell: "Node",

		Transport: "WebSocketDirect",

		Workbench: "None",
	},

	{
		Compile: ["IPC"],

		ExtensionHost: "CocoonNode",

		Name: "IPC",

		Shell: "Tauri",

		Transport: "TauriChannel",

		Workbench: "Bundled",
	},

	{
		Compile: ["Static"],

		ExtensionHost: "None",

		Name: "Minimal",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Embedded",
	},

	{
		Compile: ["Static"],

		ExtensionHost: "ServerNode",

		Name: "Remote",

		Shell: "Tauri",

		Transport: "ServerWS",

		Workbench: "RemoteWeb",
	},

	{
		Compile: ["Server"],

		ExtensionHost: "ServerNode",

		Name: "Server",

		Shell: "Tauri",

		Transport: "ServerWS",

		Workbench: "Server",
	},

	{
		Compile: ["Server"],

		ExtensionHost: "ServerNode",

		Name: "ServerBrowser",

		Shell: "Browser",

		Transport: "ServerWS",

		Workbench: "Server",
	},

	{
		Compile: ["Server"],

		ExtensionHost: "ServerNode",

		Name: "ServerNode",

		Shell: "Node",

		Transport: "ServerWS",

		Workbench: "Server",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Sidecar",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Sky",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Sky",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "SkyVineGRPCWeb",

		Shell: "Tauri",

		Transport: "VineGRPCWeb",

		Workbench: "Sky",
	},

	{
		Compile: ["Static"],

		ExtensionHost: "None",

		Name: "Static",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "VineGRPC",

		Shell: "Tauri",

		Transport: "VineGRPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "VineGRPCWeb",

		Shell: "Tauri",

		Transport: "VineGRPCWeb",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "Worker",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static",
	},

	{
		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "WorkerBrowser",

		Shell: "Browser",

		Transport: "WebSocketDirect",

		Workbench: "Bundled",
	},

	{
		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "WorkerVineGRPCWeb",

		Shell: "Tauri",

		Transport: "VineGRPCWeb",

		Workbench: "Static",
	},
];

/** Environment variable naming a build profile mapped onto a route preset. */
export const EnvProfile = "LandProfile";

/** Default route when the environment names none. */
const DefaultRoute = "Sidecar";

/** Reads one environment value, trimmed, or `Fallback` when absent/empty. */
function EnvValue(
	Name: string,

	Fallback: string,

	Env: NodeJS.ProcessEnv = process.env,
): string {
	const Value = Env[Name]?.trim();

	return Value && Value.length > 0 ? Value : Fallback;
}

/** Maps a build profile name onto its preset name (mirrors Vine `Preset_Of_Profile`). */
export function PresetOfProfile(Profile: string): string | undefined {
	return ProfilePresets.find(([Name]) => Name === Profile)?.[1];
}

/** Maps a build profile name onto its Vine policy. */
export function ProfilePolicy(Profile: string): RelayPolicy | undefined {
	const Preset = PresetOfProfile(Profile);

	return Preset ? PolicyByName(Preset) : undefined;
}

/** Maps an overlay name onto the policy of the route it implies (`undefined` for tier-only). */
export function OverlayPolicy(Overlay: string): RelayPolicy | undefined {
	const Preset = Overlays.find(([Name]) => Name === Overlay)?.[1];

	return Preset ? PolicyByName(Preset) : undefined;
}

/** Reads the route record from the environment with the Sidecar defaults. */
export function RouteFromEnv(
	Env: NodeJS.ProcessEnv = process.env,
): RouteRecord {
	const RouteEnv = Env["LandRoute"]?.trim();

	const ProfileEnv = Env["LandProfile"]?.trim();

	const Route =
		RouteEnv && RouteEnv.length > 0
			? RouteEnv
			: ProfileEnv && ProfileEnv.length > 0
				? (PresetOfProfile(ProfileEnv) ?? ProfileEnv)
				: DefaultRoute;

	return {
		Compile: EnvValue("LandCompile", "Static,ExtensionHost", Env)
			.split(",")
			.map((Each) => Each.trim())
			.filter((Each) => Each.length > 0),

		ExtensionHost: EnvValue("LandExtensionHost", "CocoonNode", Env),

		Route,

		Shell: EnvValue("LandShell", "Tauri", Env),

		Transport: EnvValue("LandTransport", "TauriIPC", Env),

		Workbench: EnvValue("LandWorkbench", "Static", Env),
	};
}

/** Resolves the Relay policy for one route record (Vine `Route::Policy_Of`). */
export function PolicyOf(Record: RouteRecord): RelayPolicy {
	const Named = RoutePolicies.find(([Name]) => Name === Record.Route);

	if (Named) return Named[1];

	if (
		Record.Workbench === "Server" ||
		["None", "WebWorker", "GroveWASM"].includes(Record.ExtensionHost)
	) {
		return DisabledPolicy;
	}

	if (Record.Workbench === "RemoteWeb") return RemotePolicy;

	if (Record.Transport === "Bridge") return BridgePolicy;

	return LoopbackPolicy;
}

/** Resolves the Relay policy from the environment. */
export function PolicyFromEnv(
	Env: NodeJS.ProcessEnv = process.env,
): RelayPolicy {
	return PolicyOf(RouteFromEnv(Env));
}

/** Policy row for a named route, if the table declares one. */
export function PolicyByName(Name: string): RelayPolicy | undefined {
	return RoutePolicies.find(([Each]) => Each === Name)?.[1];
}

/** Whether a host is loopback (`127.0.0.1`, `localhost`, `[::1]`, `::1`). */
export function IsLoopback(Host: string): boolean {
	const Bare = Host.replace(/^\[|\]$/g, "").toLowerCase();

	return (
		Bare === "127.0.0.1" ||
		Bare === "localhost" ||
		Bare === "::1" ||
		Bare.startsWith("127.")
	);
}

/** Whether `Host` may be connected under `Policy`. */
export function AllowsPeer(Policy: RelayPolicy, Host: string): boolean {
	if (IsLoopback(Host)) return true;

	return (
		Policy.Transport === "Remote" &&
		Policy.TLS === "Required" &&
		!Policy.LoopbackOnly
	);
}

/** Whether `MOUNTAIN_ENABLE_TLS` enables TLS on Vine servers/clients. */
export function TLSEnabled(): boolean {
	return /^(1|true|yes|on)$/i.test(process.env[TlsEnv]?.trim() ?? "");
}

/** Resolves a canonical Mountain preset name into a route record. */
export function PresetRecord(Name: string): RouteRecord | undefined {
	const Row = MountainPresets.find((Each) => Each.Name === Name);

	if (!Row) return undefined;

	return {
		Compile: Row.Compile,

		ExtensionHost: Row.ExtensionHost,

		Route: Row.Name,

		Shell: Row.Shell,

		Transport: Row.Transport,

		Workbench: Row.Workbench,
	};
}

/** Whether the route launches the vanilla Node server (`Workbench=Server`). */
export function ServerBranch(Record: RouteRecord): boolean {
	return Record.Workbench === "Server";
}

/** Whether the route loads the embedded Tauri asset protocol (`Workbench=Embedded`). */
export function EmbeddedBranch(Record: RouteRecord): boolean {
	return Record.Workbench === "Embedded";
}

/** Whether the route spawns the Cocoon extension-host sidecar. */
export function SpawnsCocoon(Record: RouteRecord): boolean {
	return (
		Record.ExtensionHost === "CocoonNode" ||
		Record.ExtensionHost === "CocoonInProcess"
	);
}

/** Whether the route uses the Wind/Sky shims (static/bundled/sky/embedded). */
export function UsesShims(Record: RouteRecord): boolean {
	return ["Static", "Sky", "Bundled", "Embedded"].includes(Record.Workbench);
}

/** Whether the route needs Mountain's localhost HTTP plugin (`Shell=Tauri` with Static/Sky/Bundled workbench). */
export function UsesLocalhost(Record: RouteRecord): boolean {
	return (
		Record.Shell === "Tauri" &&
		["Static", "Sky", "Bundled"].includes(Record.Workbench)
	);
}

/** Whether the route opens a Tauri workbench window (`Shell=Tauri`, workbench not None). */
export function OpensWindow(Record: RouteRecord): boolean {
	return Record.Shell === "Tauri" && Record.Workbench !== "None";
}

/** Whether the route serves the vanilla ChannelServer over Tauri IPC (R5). */
export function UsesChannelServer(Record: RouteRecord): boolean {
	return (
		(Record.Transport === "TauriChannel" ||
			Record.Transport === "TauriIPC") &&
		Record.Workbench !== "Sky"
	);
}
