/**
 * # Cocoon/Source/Configuration/Variants/Value/HostingVariants.ts: extension-host hosting variant mapping.
 *
 * @module Variants/Value/HostingVariants
 */

import type HostingRow from "../Interface/HostingRow.js";

/**
 * Every extension-host hosting variant, preserved as a mapping.
 *
 * This is the unified core hosting table: each row names its runtime `Mode`,
 * the upstream `Entry` adapter, the accepted `Transports` and the host
 * `Features` shared by the Reactor and non-Reactor plans and every build
 * flavor. `HostingPlan` and `Main.ts` read these rows instead of keeping a
 * second per-mode branch table.
 */
const HostingVariants: Readonly<Record<string, HostingRow>> = {
	CocoonChild: {
		Entry: "NodeChild",

		ExtensionHost: ["CocoonNode"],

		Features: ["extension-host-import"],

		Mode: "Child",

		Name: "CocoonChild",

		Reason: "Cocoon sidecar owns a separate extension-host child process (LAND_EXTHOST_CHILD=1)",

		Supported: true,

		Transports: ["Pipe", "Bridge", "InheritedSocket", "Stdio"],
	},

	CocoonInProcess: {
		Entry: "NodeExtensionHost",

		ExtensionHost: ["CocoonNode"],

		Features: [
			"handshake",

			"rpc",

			"maincontext",

			"reverse",

			"relay",

			"vine-server",

			"exit-gate",
		],

		Mode: "InProcess",

		Name: "CocoonInProcess",

		Reason: "Cocoon imports extensionHostProcess.js in-process (current Main path)",

		Supported: true,

		Transports: ["Pipe", "Bridge", "InheritedSocket"],
	},

	None: {
		Entry: "None",

		ExtensionHost: ["None"],

		Features: [],

		Mode: "None",

		Name: "None",

		Reason: "no extension host on this route",

		Supported: true,

		Transports: [],
	},

	ServerChild: {
		Entry: "External",

		ExtensionHost: ["ServerNode"],

		Features: [],

		Mode: "External",

		Name: "ServerChild",

		Reason: "extension host owned by the vanilla server; Cocoon reports External hosting and does not import extensionHostProcess.js",

		Supported: true,

		Transports: [],
	},

	WASM: {
		Entry: "None",

		ExtensionHost: ["GroveWASM"],

		Features: [],

		Mode: "Unsupported",

		Name: "WASM",

		Reason: "retained mapping: GroveWASM routes launch the Grove sidecar from Mountain (GroveManagement::LaunchAndManageGroveSideCar via the ExtensionHostGrove feature), which hosts the Grove WASM extension host; Cocoon does not host it and refuses explicitly (Cocoon:Hosting:WASM:Unsupported)",

		Supported: false,

		Transports: [],
	},

	WebWorker: {
		Entry: "BrowserExtensionHost",

		ExtensionHost: ["WebWorker"],

		Features: [
			"handshake",

			"rpc",

			"maincontext",

			"reverse",

			"relay",

			"worker-entry",
		],

		Mode: "Worker",

		Name: "WebWorker",

		Reason: "worker_threads Worker hosting the upstream extension host over MessagePort: browser extensionHostWorker.js original when the Rest output carries it, else node extensionHostProcess.js",

		Supported: true,

		Transports: ["MessagePort"],
	},
};

export default HostingVariants;
