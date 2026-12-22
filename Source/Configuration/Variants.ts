/**
 * # Cocoon/Source/Configuration/Variants.ts: Cocoon build, hosting and transport variant table.
 *
 * @module Variants
 *
 * ## Contract
 *
 * - `Variants`: every Cocoon build configuration preserved as a mapping row
 *   (`Main`, `Child`, `Bridge`, `Hooks`, `Bundle`, `Source`), each with
 *   `Kind` (`"Content"` or `"Build"`), `Entry`, `Config`, `Output` and `Notes`;
 *   no configuration is deleted.
 * - `HostingVariants`: every extension-host hosting variant (`ServerChild`,
 *   `CocoonChild`, `CocoonInProcess`, `WebWorker`, `WASM`, `None`) with the
 *   `ExtensionHost` route values it serves, `Supported` and `Reason`.
 * - `TransportVariants`: every extension-host transport variant (`Pipe`,
 *   `InheritedSocket`, `MessagePort`, `Bridge`, `Stdio`) with `Supported` and
 *   `Reason`; unsupported rows stay in the table as explicit mappings.
 * - `ContentVariant(Env?) -> ContentVariant`: `LAND_COCOON_VARIANT` when it
 *   names `Main`/`Child`/`Bridge`/`Hooks`; else `Child` when
 *   `LAND_EXTHOST_CHILD=1`; else `Bridge` when the route policy is `Bridge` or
 *   the route record transport is `Bridge` (`LandTransport=Bridge` /
 *   `Route=R24`); else `Main`.
 * - `BuildMode(Env?) -> BuildMode`: `LAND_COCOON_BUILD` when it names
 *   `Bundle`/`Source`; else `Bundle` for `NODE_ENV=production` or `Bundle=true`;
 *   else `Source` (unminified dev files).
 * - `SelectVariant(Env?) -> { Content, Build }`: resolved rows from `Variants`.
 * - `BundleTarget(Env?) -> { Entry, Outbase, Outdir }`: the bundle entry and
 *   output paths for the selected content variant (`Main`/`Child` under
 *   `Target/Bootstrap/Implementation/Cocoon`, `Bridge` under `Target/Bridge`,
 *   `Hooks` under `Target/Hooks`).
 * - `HostingFor(Record?, Env?) -> HostingRow`: hosting row for the route record
 *   (`LAND_EXTHOST_CHILD=1` selects `CocoonChild`; `R9`/`R32`/`InProcess` and
 *   `CocoonNode` select `CocoonInProcess`; `ServerNode` selects `ServerChild`;
 *   `WebWorker`/`GroveWASM`/`None` map to their retained rows).
 * - `TransportFor(Record?, Env?) -> TransportRow`: transport row from
 *   `LAND_EXTHOST_TRANSPORT` when named, else from the route transport
 *   (`TauriIPC`/`TauriEvents` -> `Pipe`, `Bridge` -> `Bridge`, `ServerWS` ->
 *   `InheritedSocket`, `TauriChannel` -> `Pipe`, `WsDirect`/`WebSocketDirect`
 *   -> `Stdio`).
 *
 * ## Limits
 *
 * - Selects and describes variants only; it does not spawn processes or
 *   write bundle options itself (`Configuration/BundlePlan.ts` writes the
 *   plan files `Rest Bundle` reads).
 * - `WASM` (Grove) is the only retained hosting/transport row with
 *   `Supported: false`; `WebWorker`, `InheritedSocket`, `MessagePort` and
 *   `Stdio` are implemented and `Supported: true`. The browser
 *   `extensionHostWorker.js` DOM variant is not wired.
 */

import { PolicyOf, RouteFromEnv, type RouteRecord } from "./Route.js";

/** Content variant name (what code the entry includes). */
export type ContentVariantName = "Main" | "Child" | "Bridge" | "Hooks";

/** Build mode name (how the code is emitted). */
export type BuildModeName = "Bundle" | "Source";

/** Every Cocoon variant name. */
export type VariantName = ContentVariantName | BuildModeName;

/** One Cocoon build configuration row. */
export interface VariantRow {

	readonly Name: VariantName;

	readonly Kind: "Content" | "Build";

	readonly Entry: string;

	readonly Config: string;

	readonly Output: string;

	readonly Notes: string;
}

/** Every Cocoon build configuration, preserved as a mapping. */
export const Variants: Readonly<Record<VariantName, VariantRow>> = {

	Bridge: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bridge/MainContext.ts",

		Kind: "Content",

		Name: "Bridge",

		Notes: "generated MainContext handlers forwarding Relay calls to Mountain through Protocol/Relay",

		Output: "Target/Bridge/MainContext.js",
	},

	Bundle: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

		Kind: "Build",

		Name: "Bundle",

		Notes: "Rolldown production single-file bundle (minified, npm deps inlined)",

		Output: "Target/Bootstrap/Implementation/Cocoon/Main.js",
	},

	Child: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bootstrap/Implementation/Cocoon/Child.ts",

		Kind: "Content",

		Name: "Child",

		Notes: "extension-host child only (LAND_EXTHOST_CHILD=1): _VSCODE_FILE_ROOT + extensionHostProcess.js",

		Output: "Target/Bootstrap/Implementation/Cocoon/Child/Child.js",
	},

	Hooks: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Hooks/Telemetry.ts",

		Kind: "Content",

		Name: "Hooks",

		Notes: "optional Telemetry/Debug/DevLog hooks (Source/Hooks/{Telemetry,Debug,DevLog}.ts), gated by LAND_COCOON_HOOKS",

		Output: "Target/Hooks/Telemetry.js",
	},

	Main: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

		Kind: "Content",

		Name: "Main",

		Notes: "full sidecar composition root: Rest, InitData, Socket, Handshake, MainContext/Bridge, Relay, Drive, Hooks, Debug",

		Output: "Target/Bootstrap/Implementation/Cocoon/Main.js",
	},

	Source: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

		Kind: "Build",

		Name: "Source",

		Notes: "unminified per-file dev output (Target/**) for debugging",

		Output: "Target/**",
	},
};

/** One extension-host hosting variant row. */
export interface HostingRow {

	readonly Name: string;

	readonly ExtensionHost: readonly string[];

	readonly Supported: boolean;

	readonly Reason: string;
}

/** Every extension-host hosting variant, preserved as a mapping. */
export const HostingVariants: Readonly<Record<string, HostingRow>> = {

	CocoonChild: {
		ExtensionHost: ["CocoonNode"],

		Name: "CocoonChild",

		Reason: "Cocoon sidecar owns a separate extension-host child process (LAND_EXTHOST_CHILD=1)",

		Supported: true,
	},

	CocoonInProcess: {
		ExtensionHost: ["CocoonNode"],

		Name: "CocoonInProcess",

		Reason: "Cocoon imports extensionHostProcess.js in-process (current Main path)",

		Supported: true,
	},

	None: {
		ExtensionHost: ["None"],

		Name: "None",

		Reason: "no extension host on this route",

		Supported: true,
	},

	ServerChild: {
		ExtensionHost: ["ServerNode"],

		Name: "ServerChild",

		Reason: "extension host owned by the vanilla server; Cocoon reports External hosting and does not import extensionHostProcess.js",

		Supported: true,
	},

	WASM: {
		ExtensionHost: ["GroveWASM"],

		Name: "WASM",

		Reason: "retained mapping: Grove WASM host retirement coordinated with the Grove owner; Cocoon runtime refuses explicitly (Cocoon:Hosting:WASM:Unsupported)",

		Supported: false,
	},

	WebWorker: {
		ExtensionHost: ["WebWorker"],

		Name: "WebWorker",

		Reason: "worker_threads Worker hosting node extensionHostProcess.js over MessagePort (browser extensionHostWorker.js DOM variant not wired)",

		Supported: true,
	},
};

/** One extension-host transport variant row. */
export interface TransportRow {

	readonly Name: string;

	readonly Supported: boolean;

	readonly Reason: string;
}

/** Every extension-host transport variant, preserved as a mapping. */
export const TransportVariants: Readonly<Record<string, TransportRow>> = {

	Bridge: {
		Name: "Bridge",

		Reason: "generated MainContext forwarding through Protocol/Relay (R24 NodeBridge)",

		Supported: true,
	},

	InheritedSocket: {
		Name: "InheritedSocket",

		Reason: "inherited socket fd (LAND_EXTHOST_FD/VSCODE_EXTHOST_FD) wrapped as net.Socket({fd}); missing fd refuses Cocoon:Transport:InheritedSocket:MissingFd",

		Supported: true,
	},

	MessagePort: {
		Name: "MessagePort",

		Reason: "MessagePort transport over worker_threads MessageChannel (WebWorker hosting; VSCODE_WILL_SEND_MESSAGE_PORT handshake)",

		Supported: true,
	},

	Pipe: {
		Name: "Pipe",

		Reason: "Cocoon listens on a named pipe/socket (Protocol/Socket, VSCODE_EXTHOST_IPC_HOOK, LAND_EXTHOST_SOCKET override)",

		Supported: true,
	},

	Stdio: {
		Name: "Stdio",

		Reason: "length-prefixed (4-byte big-endian) frames over child stdin/stdout with a MessagePort shim (stderr logs)",

		Supported: true,
	},
};

/** Reads one environment value, trimmed, or `Fallback` when absent/empty. */
function EnvValue(
	Env: NodeJS.ProcessEnv,

	Name: string,

	Fallback: string,
): string {

	const Value = Env[Name]?.trim();

	return Value && Value.length > 0 ? Value : Fallback;
}

/** Resolved content variant for the build environment. */
export function ContentVariant(
	Env: NodeJS.ProcessEnv = process.env,
): ContentVariantName {

	const Explicit = Env["LAND_COCOON_VARIANT"]?.trim();

	if (
		Explicit === "Main" ||
		Explicit === "Child" ||
		Explicit === "Bridge" ||
		Explicit === "Hooks"
	) {
		return Explicit;
	}

	if (Env["LAND_EXTHOST_CHILD"] === "1") return "Child";

	const Record = RouteFromEnv(Env);

	if (
		PolicyOf(Record).Transport === "Bridge" ||
		Record.Transport === "Bridge"
	) {
		return "Bridge";
	}

	return "Main";
}

/** Resolved build mode for the build environment. */
export function BuildMode(Env: NodeJS.ProcessEnv = process.env): BuildModeName {

	const Explicit = Env["LAND_COCOON_BUILD"]?.trim();

	if (Explicit === "Bundle" || Explicit === "Source") return Explicit;

	if (Env["NODE_ENV"] === "production" || Env["Bundle"] === "true") {
		return "Bundle";
	}

	return "Source";
}

/** Resolved content and build rows for the environment. */
export function SelectVariant(Env: NodeJS.ProcessEnv = process.env): {

	readonly Content: VariantRow;

	readonly Build: VariantRow;
} {

	return {
		Build: Variants[BuildMode(Env)],

		Content: Variants[ContentVariant(Env)],
	};
}

/** Bootstrap entry and output paths for the selected content variant. */
export function BundleTarget(Env: NodeJS.ProcessEnv = process.env): {

	readonly Entry: string;

	readonly Outbase: string;

	readonly Outdir: string;
} {

	const Content = ContentVariant(Env);

	if (Content === "Bridge") {
		return {
			Entry: "Source/Bridge/MainContext.ts",

			Outbase: "Source/Bridge",

			Outdir: "Target/Bridge",
		};
	}

	if (Content === "Hooks") {
		return {
			Entry: "Source/Hooks/Telemetry.ts",

			Outbase: "Source/Hooks",

			Outdir: "Target/Hooks",
		};
	}

	if (Content === "Child") {
		return {
			Entry: "Source/Bootstrap/Implementation/Cocoon/Child.ts",

			Outbase: "Source/Bootstrap/Implementation/Cocoon",

			Outdir: "Target/Bootstrap/Implementation/Cocoon/Child",
		};
	}

	return {
		Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

		Outbase: "Source/Bootstrap/Implementation/Cocoon",

		Outdir: "Target/Bootstrap/Implementation/Cocoon",
	};
}

/** Hosting variant row for the route record. */
export function HostingFor(
	Record: RouteRecord = RouteFromEnv(),

	Env: NodeJS.ProcessEnv = process.env,
): HostingRow {

	if (Env["LAND_EXTHOST_CHILD"] === "1")

		return HostingVariants["CocoonChild"]!;

	if (
		Record.Route === "R9" ||
		Record.Route === "R32" ||
		Record.Route === "InProcess"
	) {
		return HostingVariants["CocoonInProcess"]!;
	}

	switch (Record.ExtensionHost) {
		case "ServerNode":
			return HostingVariants["ServerChild"]!;

		case "WebWorker":
			return HostingVariants["WebWorker"]!;

		case "GroveWASM":
			return HostingVariants["WASM"]!;

		case "None":
			return HostingVariants["None"]!;

		case "CocoonNode":
		default:
			return HostingVariants["CocoonInProcess"]!;
	}
}

/** Transport variant row for the route record. */
export function TransportFor(
	Record: RouteRecord = RouteFromEnv(),

	Env: NodeJS.ProcessEnv = process.env,
): TransportRow {

	const Explicit = Env["LAND_EXTHOST_TRANSPORT"]?.trim();

	if (Explicit && HostingOrTransport(Explicit)) {
		return TransportVariants[Explicit]!;
	}

	if (Record.ExtensionHost === "WebWorker") {
		return TransportVariants["MessagePort"]!;
	}

	switch (Record.Transport) {
		case "Bridge":
			return TransportVariants["Bridge"]!;

		case "ServerWS":
			return TransportVariants["InheritedSocket"]!;

		case "TauriChannel":
			return TransportVariants["Pipe"]!;

		case "WsDirect":
		case "WebSocketDirect":
			return TransportVariants["Stdio"]!;

		case "TauriIPC":
		case "TauriEvents":
		default:
			return TransportVariants["Pipe"]!;
	}
}

/** Whether `Name` is a declared transport variant. */
function HostingOrTransport(Name: string): boolean {

	return Object.hasOwn(TransportVariants, Name);
}

declare const __LAND_COCOON_VARIANT__: string | undefined;

declare const __LAND_COCOON_BUILD__: string | undefined;

declare const __LAND_COCOON_HOSTING__: string | undefined;

declare const __LAND_COCOON_TRANSPORT__: string | undefined;

/** Build-time defines baked by the bundle plan. */
export function Compiled(): {

	readonly Variant: string;

	readonly Build: string;

	readonly Hosting: string;

	readonly Transport: string;

	readonly Baked: boolean;
} {

	const Variant =
		typeof __LAND_COCOON_VARIANT__ === "string"
			? __LAND_COCOON_VARIANT__
			: undefined;

	const Build =
		typeof __LAND_COCOON_BUILD__ === "string"
			? __LAND_COCOON_BUILD__
			: undefined;

	const Hosting =
		typeof __LAND_COCOON_HOSTING__ === "string"
			? __LAND_COCOON_HOSTING__
			: undefined;

	const Transport =
		typeof __LAND_COCOON_TRANSPORT__ === "string"
			? __LAND_COCOON_TRANSPORT__
			: undefined;

	return {
		Baked:
			Variant !== undefined &&
			Build !== undefined &&
			Hosting !== undefined &&
			Transport !== undefined,

		Build: Build ?? BuildMode(),

		Hosting: Hosting ?? HostingFor().Name,

		Transport: Transport ?? TransportFor().Name,

		Variant: Variant ?? ContentVariant(),
	};
}

/** Environment value helper exported for gates (`LAND_COCOON_*` readers). */
export function VariantEnvironment(
	Env: NodeJS.ProcessEnv = process.env,

	Name: string,

	Fallback: string,
): string {

	return EnvValue(Env, Name, Fallback);
}
