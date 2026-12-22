import { PolicyFromEnv, RouteFromEnv } from "./Route.js";

export const Variants = {

	Bridge: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bridge/MainContext.ts",

		Kind: "Content",

		Name: "Bridge",

		Notes: "generated MainContext handlers forwarding Relay calls to Mountain through Protocol/Relay",

		Output: "Target/Bridge/MainContext.js"
	},

	Bundle: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

		Kind: "Build",

		Name: "Bundle",

		Notes: "Rolldown production single-file bundle (minified, npm deps inlined)",

		Output: "Target/Bootstrap/Implementation/Cocoon/Main.js"
	},

	Child: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bootstrap/Implementation/Cocoon/Child.ts",

		Kind: "Content",

		Name: "Child",

		Notes: "extension-host child only (LAND_EXTHOST_CHILD=1): _VSCODE_FILE_ROOT + extensionHostProcess.js",

		Output: "Target/Bootstrap/Implementation/Cocoon/Child/Child.js"
	},

	Hooks: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Hooks/Telemetry.ts",

		Kind: "Content",

		Name: "Hooks",

		Notes: "optional Telemetry/Debug/DevLog hooks (Source/Hooks/{Telemetry,Debug,DevLog}.ts), gated by LAND_COCOON_HOOKS",

		Output: "Target/Hooks/Telemetry.js"
	},

	Main: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

		Kind: "Content",

		Name: "Main",

		Notes: "full sidecar composition root: Rest, InitData, Socket, Handshake, MainContext/Bridge, Relay, Drive, Hooks, Debug",

		Output: "Target/Bootstrap/Implementation/Cocoon/Main.js"
	},

	Source: {
		Config: "Configuration/BundlePlan.js",

		Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

		Kind: "Build",

		Name: "Source",

		Notes: "unminified per-file dev output (Target/**) for debugging",

		Output: "Target/**"
	}
};

export const HostingVariants = {

	CocoonChild: {
		ExtensionHost: ["CocoonNode"],

		Name: "CocoonChild",

		Reason: "Cocoon sidecar owns a separate extension-host child process (LAND_EXTHOST_CHILD=1)",

		Supported: true
	},

	CocoonInProcess: {
		ExtensionHost: ["CocoonNode"],

		Name: "CocoonInProcess",

		Reason: "Cocoon imports extensionHostProcess.js in-process (current Main path)",

		Supported: true
	},

	None: {
		ExtensionHost: ["None"],

		Name: "None",

		Reason: "no extension host on this route",

		Supported: true
	},

	ServerChild: {
		ExtensionHost: ["ServerNode"],

		Name: "ServerChild",

		Reason: "extension host owned by the vanilla server; Cocoon reports External hosting and does not import extensionHostProcess.js",

		Supported: true
	},

	WASM: {
		ExtensionHost: ["GroveWASM"],

		Name: "WASM",

		Reason: "retained mapping: Grove WASM host retirement coordinated with the Grove owner; Cocoon runtime refuses explicitly (Cocoon:Hosting:WASM:Unsupported)",

		Supported: false
	},

	WebWorker: {
		ExtensionHost: ["WebWorker"],

		Name: "WebWorker",

		Reason: "worker_threads Worker hosting node extensionHostProcess.js over MessagePort (browser extensionHostWorker.js DOM variant not wired)",

		Supported: true
	}
};

export const TransportVariants = {

	Bridge: {
		Name: "Bridge",

		Reason: "generated MainContext forwarding through Protocol/Relay (R24 NodeBridge)",

		Supported: true
	},

	InheritedSocket: {
		Name: "InheritedSocket",

		Reason: "inherited socket fd (LAND_EXTHOST_FD/VSCODE_EXTHOST_FD) wrapped as net.Socket({fd}); missing fd refuses Cocoon:Transport:InheritedSocket:MissingFd",

		Supported: true
	},

	MessagePort: {
		Name: "MessagePort",

		Reason: "MessagePort transport over worker_threads MessageChannel (WebWorker hosting; VSCODE_WILL_SEND_MESSAGE_PORT handshake)",

		Supported: true
	},

	Pipe: {
		Name: "Pipe",

		Reason: "Cocoon listens on a named pipe/socket (Protocol/Socket, VSCODE_EXTHOST_IPC_HOOK, LAND_EXTHOST_SOCKET override)",

		Supported: true
	},

	Stdio: {
		Name: "Stdio",

		Reason: "length-prefixed (4-byte big-endian) frames over child stdin/stdout with a MessagePort shim (stderr logs)",

		Supported: true
	}
};

function EnvValue(Env, Name, Fallback) {

	const Value = Env[Name]?.trim();

	return Value && Value.length > 0 ? Value : Fallback;
}

export function ContentVariant(Env = process.env) {

	const Explicit = Env["LAND_COCOON_VARIANT"]?.trim();

	if (Explicit === "Main" || Explicit === "Child" || Explicit === "Bridge" || Explicit === "Hooks") {
		return Explicit;
	}

	if (Env["LAND_EXTHOST_CHILD"] === "1") return "Child";

	if (PolicyFromEnv().Transport === "Bridge") return "Bridge";

	return "Main";
}

export function BuildMode(Env = process.env) {

	const Explicit = Env["LAND_COCOON_BUILD"]?.trim();

	if (Explicit === "Bundle" || Explicit === "Source") return Explicit;

	if (Env["NODE_ENV"] === "production" || Env["Bundle"] === "true") {
		return "Bundle";
	}

	return "Source";
}

export function SelectVariant(Env = process.env) {

	return {
		Build: Variants[BuildMode(Env)],

		Content: Variants[ContentVariant(Env)]
	};
}

export function BundleTarget(Env = process.env) {

	const Content = ContentVariant(Env);

	if (Content === "Bridge") {
		return {
			Entry: "Source/Bridge/MainContext.ts",

			Outbase: "Source/Bridge",

			Outdir: "Target/Bridge"
		};
	}

	if (Content === "Hooks") {
		return {
			Entry: "Source/Hooks/Telemetry.ts",

			Outbase: "Source/Hooks",

			Outdir: "Target/Hooks"
		};
	}

	if (Content === "Child") {
		return {
			Entry: "Source/Bootstrap/Implementation/Cocoon/Child.ts",

			Outbase: "Source/Bootstrap/Implementation/Cocoon",

			Outdir: "Target/Bootstrap/Implementation/Cocoon/Child"
		};
	}

	return {
		Entry: "Source/Bootstrap/Implementation/Cocoon/Main.ts",

		Outbase: "Source/Bootstrap/Implementation/Cocoon",

		Outdir: "Target/Bootstrap/Implementation/Cocoon"
	};
}

export function HostingFor(Record = RouteFromEnv(), Env = process.env) {

	if (Env["LAND_EXTHOST_CHILD"] === "1") return HostingVariants["CocoonChild"];

	if (Record.Route === "R9" || Record.Route === "R32" || Record.Route === "InProcess") {
		return HostingVariants["CocoonInProcess"];
	}

	switch (Record.ExtensionHost) {
		case "ServerNode": return HostingVariants["ServerChild"];

		case "WebWorker": return HostingVariants["WebWorker"];

		case "GroveWASM": return HostingVariants["WASM"];

		case "None": return HostingVariants["None"];

		case "CocoonNode":
		default: return HostingVariants["CocoonInProcess"];
	}
}

export function TransportFor(Record = RouteFromEnv(), Env = process.env) {

	const Explicit = Env["LAND_EXTHOST_TRANSPORT"]?.trim();

	if (Explicit && HostingOrTransport(Explicit)) {
		return TransportVariants[Explicit];
	}

	if (Record.ExtensionHost === "WebWorker") {
		return TransportVariants["MessagePort"];
	}

	switch (Record.Transport) {
		case "Bridge": return TransportVariants["Bridge"];

		case "ServerWS": return TransportVariants["InheritedSocket"];

		case "TauriChannel": return TransportVariants["Pipe"];

		case "WsDirect":
		case "WebSocketDirect": return TransportVariants["Stdio"];

		case "TauriIPC":
		case "TauriEvents":
		default: return TransportVariants["Pipe"];
	}
}

function HostingOrTransport(Name) {

	return Object.hasOwn(TransportVariants, Name);
}

export function Compiled() {

	const Variant = typeof __LAND_COCOON_VARIANT__ === "string" ? __LAND_COCOON_VARIANT__ : undefined;

	const Build = typeof __LAND_COCOON_BUILD__ === "string" ? __LAND_COCOON_BUILD__ : undefined;

	const Hosting = typeof __LAND_COCOON_HOSTING__ === "string" ? __LAND_COCOON_HOSTING__ : undefined;

	const Transport = typeof __LAND_COCOON_TRANSPORT__ === "string" ? __LAND_COCOON_TRANSPORT__ : undefined;

	return {
		Baked: Variant !== undefined && Build !== undefined && Hosting !== undefined && Transport !== undefined,

		Build: Build ?? BuildMode(),

		Hosting: Hosting ?? HostingFor().Name,

		Transport: Transport ?? TransportFor().Name,

		Variant: Variant ?? ContentVariant()
	};
}

export function VariantEnvironment(Env = process.env, Name, Fallback) {

	return EnvValue(Env, Name, Fallback);
}
