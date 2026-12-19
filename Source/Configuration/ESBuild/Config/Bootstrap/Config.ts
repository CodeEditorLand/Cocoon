import { ResolveDefines } from "@codeeditorland/wind/Configuration/Defines.js";
import type { BuildOptions } from "esbuild";

import * as Environment from "../../Constant/Environment/Constant.js";

/**
 * ESBuild config for the self-contained Bootstrap bundle.
 *
 * Unlike the Target build (which uses `packages: "external"` and relies on
 * node_modules being present at runtime), this config inlines every npm
 * dependency into a single file. The result is deployed inside the .app
 * bundle at Contents/Resources/Cocoon/Target/Bootstrap/Implementation/Cocoon/
 * Main.js, where no node_modules directory exists.
 *
 * All Cocoon runtime deps (effect, @effect/platform-node, @grpc/grpc-js, ...)
 * are pure JavaScript - no native .node bindings - so full inlining is safe.
 * Only Node.js built-ins (node:*) and the vscode/electron stubs that are
 * never reached at runtime are kept external.
 */
const BootstrapConfig: BuildOptions = {
	banner: {
		js: "import { createRequire as __cjsRequire } from 'module';\nconst require = __cjsRequire(import.meta.url);\n",
	},

	bundle: true,

	color: true,

	define: {
		...ResolveDefines(process.env),

		"process.env.NODE_ENV": JSON.stringify(
			process.env["NODE_ENV"] ||
				(Environment.On ? "development" : "production"),
		),
	},

	drop: Environment.On ? [] : ["debugger"],

	entryPoints: ["Source/Bootstrap/Implementation/Cocoon/Main.ts"],

	external: ["node:*", "vscode", "electron"],

	format: "esm",

	keepNames: Environment.On,

	legalComments: "none",

	loader: {
		".json": "json",
	},

	logLevel: Environment.On ? "debug" : "info",

	minify: !Environment.On,

	outbase: "Source/Bootstrap/Implementation/Cocoon",

	outdir: "Target/Bootstrap/Implementation/Cocoon",

	// outdir + outbase instead of outfile to avoid the outfile/outdir conflict
	// when deepmerged into @playform/build's default config (which has outdir).
	// With outbase = "Source/Bootstrap/Implementation/Cocoon", the single entry
	// point Main.ts maps to outdir/Main.js.
	platform: "node",

	sourcemap: Environment.On,

	// Only Node.js built-ins and host stubs - everything else is inlined.
	target: "esnext",

	// CJS packages bundled into ESM use esbuild's __require2 shim which throws
	// "Dynamic require of X is not supported" unless a real `require` is in
	// scope. Banner injects createRequire so all CJS require() calls resolve.
	// Use a private alias to avoid clashing with bundled CJS modules that
	// also `import { createRequire } from "module"` at the top level.
	treeShaking: true,

	// The shared vocabulary comes from `Common/.../Build/Define.rs`; the
	// Node-side `process.env.NODE_ENV` mirror stays here because it names a
	// Node global, not a bundler define in the shared table.
	tsconfig: "tsconfig.json",

	write: true,
};

export default BootstrapConfig;
