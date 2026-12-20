/**
 * # Cocoon/Source/Configuration/Route.ts: route record and Vine policy mirror.
 *
 * @module Configuration/Route
 *
 * ## Contract
 *
 * - `RouteRecord`/`RelayPolicy`/`RelayTransport`/`RelayTls`: the same route
 *   record and policy shape as Vine `Configuration/Source/Route.rs`.
 * - `RouteFromEnv()`: reads `LandRoute`, `LandShell`, `LandWorkbench`,
 *   `LandExtensionHost`, `LandTransport` and `LandCompile` (Sidecar defaults:
 *   `Sidecar`, `Tauri`, `Static`, `CocoonNode`, `TauriIPC`,
 *   `Static,ExtensionHost`).
 * - `RoutePolicies`: every named R1-R43 and profile row with its policy
 *   (`DisabledPolicy`, `LoopbackPolicy`, `BridgePolicy`, `RemotePolicy`);
 *   none is deleted.
 * - `PolicyOf(Record)`: named row first, else dimension inference
 *   (`Workbench=Server` or `ExtensionHost=None|WebWorker|GroveWasm` ->
 *   `Disabled`; `Workbench=RemoteWeb` -> `Remote`; `Transport=Bridge` ->
 *   `Bridge`; else `Loopback`).
 * - `PolicyFromEnv()`/`PolicyByName(Name)`.
 * - `AllowsPeer(Policy, Host)`: loopback always; non-loopback only for a
 *   `Remote` policy with `Tls: "Required"` and `!LoopbackOnly`.
 * - `TlsEnabled()`: `MOUNTAIN_ENABLE_TLS` (`1`/`true`/`yes`/`on`).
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

/** TLS requirement of one route policy (mirrors Vine `Route::Tls`). */
export type RelayTls = "Optional" | "Required";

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
	readonly Tls: RelayTls;
	readonly LoopbackOnly: boolean;
}

/** Disabled policy: Vine gRPC is not in the route path. */
export const DisabledPolicy: RelayPolicy = {
	LoopbackOnly: true,
	RequireToken: true,
	Tls: "Optional",
	Transport: "Disabled",
};

/** Loopback policy: token required, TLS optional, loopback only. */
export const LoopbackPolicy: RelayPolicy = {
	LoopbackOnly: true,
	RequireToken: true,
	Tls: "Optional",
	Transport: "Loopback",
};

/** Bridge policy: generic envelope hop on loopback. */
export const BridgePolicy: RelayPolicy = {
	LoopbackOnly: true,
	RequireToken: true,
	Tls: "Optional",
	Transport: "Bridge",
};

/** Remote policy: non-loopback gRPC with token and TLS required. */
export const RemotePolicy: RelayPolicy = {
	LoopbackOnly: false,
	RequireToken: true,
	Tls: "Required",
	Transport: "Remote",
};

/** Every named route and its policy row (mirrors Vine `Route::ROUTES`). */
export const RoutePolicies: ReadonlyArray<
	readonly [string, RelayPolicy]
> = [
	["R1", DisabledPolicy],
	["R2", DisabledPolicy],
	["R3", LoopbackPolicy],
	["R4", DisabledPolicy],
	["R5", LoopbackPolicy],
	["R6", DisabledPolicy],
	["R7", LoopbackPolicy],
	["R8", LoopbackPolicy],
	["R9", LoopbackPolicy],
	["R10", DisabledPolicy],
	["R11", DisabledPolicy],
	["R12", RemotePolicy],
	["R13", DisabledPolicy],
	["R14", LoopbackPolicy],
	["R15", DisabledPolicy],
	["R16", LoopbackPolicy],
	["R17", DisabledPolicy],
	["R18", DisabledPolicy],
	["R19", DisabledPolicy],
	["R20", RemotePolicy],
	["R21", DisabledPolicy],
	["R22", DisabledPolicy],
	["R23", DisabledPolicy],
	["R24", BridgePolicy],
	["R24-NodeBridge", BridgePolicy],
	["R24-RustParent", LoopbackPolicy],
	["R25", LoopbackPolicy],
	["R26", LoopbackPolicy],
	["R27", DisabledPolicy],
	["R28", RemotePolicy],
	["R29", DisabledPolicy],
	["R30", LoopbackPolicy],
	["R31", LoopbackPolicy],
	["R32", LoopbackPolicy],
	["R33", LoopbackPolicy],
	["R34", DisabledPolicy],
	["R35", LoopbackPolicy],
	["R36", LoopbackPolicy],
	["R37", LoopbackPolicy],
	["R38", RemotePolicy],
	["R39", LoopbackPolicy],
	["R40", LoopbackPolicy],
	["R41", LoopbackPolicy],
	["R42", LoopbackPolicy],
	["R43", DisabledPolicy],
	["Server", DisabledPolicy],
	["Static", DisabledPolicy],
	["Sidecar", LoopbackPolicy],
	["IPC", LoopbackPolicy],
	["Remote", RemotePolicy],
	["NodeBridge", BridgePolicy],
	["RustParent", LoopbackPolicy],
	["Headless", LoopbackPolicy],
	["MultiWindow", LoopbackPolicy],
	["MultiWorkspace", LoopbackPolicy],
	["MultiHost", LoopbackPolicy],
	["Embedded", LoopbackPolicy],
	["Minimal", DisabledPolicy],
	["Portable", LoopbackPolicy],
	["Offline", LoopbackPolicy],
	["HotReload", LoopbackPolicy],
	["Smoke", LoopbackPolicy],
	["Worker", DisabledPolicy],
	["WebWorker", DisabledPolicy],
	["GroveWasm", DisabledPolicy],
	["InProcess", LoopbackPolicy],
];

/** Default route when the environment names none. */
const DefaultRoute = "Sidecar";

/** Reads one environment value, trimmed, or `Fallback` when absent/empty. */
function EnvValue(Name: string, Fallback: string): string {
	const Value = process.env[Name]?.trim();

	return Value && Value.length > 0 ? Value : Fallback;
}

/** Reads the route record from the environment with the Sidecar defaults. */
export function RouteFromEnv(): RouteRecord {
	return {
		Compile: EnvValue("LandCompile", "Static,ExtensionHost")
			.split(",")
			.map((Each) => Each.trim())
			.filter((Each) => Each.length > 0),

		ExtensionHost: EnvValue("LandExtensionHost", "CocoonNode"),

		Route: EnvValue("LandRoute", DefaultRoute),

		Shell: EnvValue("LandShell", "Tauri"),

		Transport: EnvValue("LandTransport", "TauriIPC"),

		Workbench: EnvValue("LandWorkbench", "Static"),
	};
}

/** Resolves the Relay policy for one route record (Vine `Route::Policy_Of`). */
export function PolicyOf(Record: RouteRecord): RelayPolicy {
	const Named = RoutePolicies.find(([Name]) => Name === Record.Route);

	if (Named) return Named[1];

	if (
		Record.Workbench === "Server" ||
		["None", "WebWorker", "GroveWasm"].includes(Record.ExtensionHost)
	) {
		return DisabledPolicy;
	}

	if (Record.Workbench === "RemoteWeb") return RemotePolicy;

	if (Record.Transport === "Bridge") return BridgePolicy;

	return LoopbackPolicy;
}

/** Resolves the Relay policy from the environment. */
export function PolicyFromEnv(): RelayPolicy {
	return PolicyOf(RouteFromEnv());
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
		Policy.Tls === "Required" &&
		!Policy.LoopbackOnly
	);
}

/** Whether `MOUNTAIN_ENABLE_TLS` enables TLS on Vine servers/clients. */
export function TlsEnabled(): boolean {
	return /^(1|true|yes|on)$/i.test(process.env[TlsEnv]?.trim() ?? "");
}
