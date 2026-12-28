/**
 * # Cocoon/Source/Configuration/Variants/Value/Variants.ts: Cocoon build configuration mapping.
 *
 * @module Variants/Value/Variants
 */

import type VariantName from "../Type/VariantName.js";

import type VariantRow from "../Interface/VariantRow.js";

/** Every Cocoon build configuration, preserved as a mapping. */
const Variants: Readonly<Record<VariantName, VariantRow>> = {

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

export default Variants;
