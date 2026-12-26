/**
 * # Cocoon/Source/Configuration/Variants/Value/HostingVariants.ts: extension-host hosting variant mapping.
 *
 * @module Variants/Value/HostingVariants
 */

import type HostingRow from "../Interface/HostingRow.js";

/** Every extension-host hosting variant, preserved as a mapping. */
const HostingVariants: Readonly<Record<string, HostingRow>> = {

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

export default HostingVariants;
