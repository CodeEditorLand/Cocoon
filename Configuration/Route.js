export const TlsEnv = "MOUNTAIN_ENABLE_TLS";

export const DisabledPolicy = {

	LoopbackOnly: true,

	RequireToken: true,

	TLS: "Optional",

	Transport: "Disabled"
};

export const LoopbackPolicy = {

	LoopbackOnly: true,

	RequireToken: true,

	TLS: "Optional",

	Transport: "Loopback"
};

export const BridgePolicy = {

	LoopbackOnly: true,

	RequireToken: true,

	TLS: "Optional",

	Transport: "Bridge"
};

export const RemotePolicy = {

	LoopbackOnly: false,

	RequireToken: true,

	TLS: "Required",

	Transport: "Remote"
};

export const RoutePolicies = [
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

	["InProcess", LoopbackPolicy]
];

export const ProfilePresets = [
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

	["release-ipc", "IPC"]
];

export const Overlays = [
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

	["Telemetry", null]
];

export const MountainPresets = [
	{

		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Bundled",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Bundled"
	},

	{

		Compile: ["Desktop"],

		ExtensionHost: "ServerNode",

		Name: "Electron",

		Shell: "Electron",

		Transport: "ElectronIPC",

		Workbench: "Desktop"
	},

	{

		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Embedded",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Embedded"
	},

	{

		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "GroveWASM",

		Name: "Grove",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static"
	},

	{

		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "GroveWASM",

		Name: "GroveWeb",

		Shell: "Browser",

		Transport: "WebSocketDirect",

		Workbench: "Bundled"
	},

	{

		Compile: ["ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Headless",

		Shell: "Node",

		Transport: "WebSocketDirect",

		Workbench: "None"
	},

	{

		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "HeadlessWorker",

		Shell: "Node",

		Transport: "WebSocketDirect",

		Workbench: "None"
	},

	{

		Compile: ["IPC"],

		ExtensionHost: "CocoonNode",

		Name: "IPC",

		Shell: "Tauri",

		Transport: "TauriChannel",

		Workbench: "Bundled"
	},

	{

		Compile: ["Static"],

		ExtensionHost: "None",

		Name: "Minimal",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Embedded"
	},

	{

		Compile: ["Static"],

		ExtensionHost: "ServerNode",

		Name: "Remote",

		Shell: "Tauri",

		Transport: "ServerWS",

		Workbench: "RemoteWeb"
	},

	{

		Compile: ["Server"],

		ExtensionHost: "ServerNode",

		Name: "Server",

		Shell: "Tauri",

		Transport: "ServerWS",

		Workbench: "Server"
	},

	{

		Compile: ["Server"],

		ExtensionHost: "ServerNode",

		Name: "ServerBrowser",

		Shell: "Browser",

		Transport: "ServerWS",

		Workbench: "Server"
	},

	{

		Compile: ["Server"],

		ExtensionHost: "ServerNode",

		Name: "ServerNode",

		Shell: "Node",

		Transport: "ServerWS",

		Workbench: "Server"
	},

	{

		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Sidecar",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static"
	},

	{

		Compile: ["Static", "ExtensionHost"],

		ExtensionHost: "CocoonNode",

		Name: "Sky",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Sky"
	},

	{

		Compile: ["Static"],

		ExtensionHost: "None",

		Name: "Static",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static"
	},

	{

		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "Worker",

		Shell: "Tauri",

		Transport: "TauriIPC",

		Workbench: "Static"
	},

	{

		Compile: ["Static", "ExtensionHostWorker"],

		ExtensionHost: "WebWorker",

		Name: "WorkerBrowser",

		Shell: "Browser",

		Transport: "WebSocketDirect",

		Workbench: "Bundled"
	}
];

export const EnvProfile = "LandProfile";

const DefaultRoute = "Sidecar";

function EnvValue(Name, Fallback) {

	const Value = process.env[Name]?.trim();

	return Value && Value.length > 0 ? Value : Fallback;
}

export function PresetOfProfile(Profile) {

	return ProfilePresets.find(([Name]) => Name === Profile)?.[1];
}

export function ProfilePolicy(Profile) {

	const Preset = PresetOfProfile(Profile);

	return Preset ? PolicyByName(Preset) : undefined;
}

export function OverlayPolicy(Overlay) {

	const Preset = Overlays.find(([Name]) => Name === Overlay)?.[1];

	return Preset ? PolicyByName(Preset) : undefined;
}

export function RouteFromEnv() {

	const RouteEnv = process.env["LandRoute"]?.trim();

	const ProfileEnv = process.env[EnvProfile]?.trim();

	const Route = RouteEnv && RouteEnv.length > 0 ? RouteEnv : ProfileEnv && ProfileEnv.length > 0 ? PresetOfProfile(ProfileEnv) ?? ProfileEnv : DefaultRoute;

	return {
		Compile: EnvValue("LandCompile", "Static,ExtensionHost").split(",").map((Each) => Each.trim()).filter((Each) => Each.length > 0),

		ExtensionHost: EnvValue("LandExtensionHost", "CocoonNode"),

		Route,

		Shell: EnvValue("LandShell", "Tauri"),

		Transport: EnvValue("LandTransport", "TauriIPC"),

		Workbench: EnvValue("LandWorkbench", "Static")
	};
}

export function PolicyOf(Record) {

	const Named = RoutePolicies.find(([Name]) => Name === Record.Route);

	if (Named) return Named[1];

	if (Record.Workbench === "Server" || [
		"None",

		"WebWorker",

		"GroveWASM"
	].includes(Record.ExtensionHost)) {
		return DisabledPolicy;
	}

	if (Record.Workbench === "RemoteWeb") return RemotePolicy;

	if (Record.Transport === "Bridge") return BridgePolicy;

	return LoopbackPolicy;
}

export function PolicyFromEnv() {

	return PolicyOf(RouteFromEnv());
}

export function PolicyByName(Name) {

	return RoutePolicies.find(([Each]) => Each === Name)?.[1];
}

export function IsLoopback(Host) {

	const Bare = Host.replace(/^\[|\]$/g, "").toLowerCase();

	return Bare === "127.0.0.1" || Bare === "localhost" || Bare === "::1" || Bare.startsWith("127.");
}

export function AllowsPeer(Policy, Host) {

	if (IsLoopback(Host)) return true;

	return Policy.Transport === "Remote" && Policy.TLS === "Required" && !Policy.LoopbackOnly;
}

export function TLSEnabled() {

	return /^(1|true|yes|on)$/i.test(process.env[TlsEnv]?.trim() ?? "");
}

export function PresetRecord(Name) {

	const Row = MountainPresets.find((Each) => Each.Name === Name);

	if (!Row) return undefined;

	return {
		Compile: Row.Compile,

		ExtensionHost: Row.ExtensionHost,

		Route: Row.Name,

		Shell: Row.Shell,

		Transport: Row.Transport,

		Workbench: Row.Workbench
	};
}

export function ServerBranch(Record) {

	return Record.Workbench === "Server";
}

export function EmbeddedBranch(Record) {

	return Record.Workbench === "Embedded";
}

export function SpawnsCocoon(Record) {

	return Record.ExtensionHost === "CocoonNode" || Record.ExtensionHost === "CocoonInProcess";
}

export function UsesShims(Record) {

	return [
		"Static",

		"Sky",

		"Bundled",

		"Embedded"
	].includes(Record.Workbench);
}

export function UsesLocalhost(Record) {

	return Record.Shell === "Tauri" && [
		"Static",

		"Sky",

		"Bundled"
	].includes(Record.Workbench);
}

export function OpensWindow(Record) {

	return Record.Shell === "Tauri" && Record.Workbench !== "None";
}

export function UsesChannelServer(Record) {

	return (Record.Transport === "TauriChannel" || Record.Transport === "TauriIPC") && Record.Workbench !== "Sky";
}
