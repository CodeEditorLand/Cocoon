/**
 * # Cocoon/Source/Configuration/ESBuild/Config/Bootstrap/Config.ts: ESBuild options for the self-contained Bootstrap bundle.
 *
 * @module Bootstrap/Config
 *
 * ## Contract
 *
 * - `default` (`BootstrapConfig: BuildOptions`): bundles the selected content
 *   variant entry (`BundleTarget(process.env)` from `Source/Variants.ts`: default
 *   `Source/Bootstrap/Implementation/Cocoon/Main.ts`, `Child.ts` for
 *   `LAND_EXTHOST_CHILD=1`/`LAND_COCOON_VARIANT=Child`,
 *   `Source/Bridge/MainContext.ts` for the `Bridge` variant) into the matching
 *   `Target/**` output path as ESM for `node`.
 * - `MUST` inline every npm dependency: `external` lists only `node:*`, `vscode`, and `electron` (mechanism: `bundle: true` plus that `external` array).
 * - `MUST` keep a real `require` in scope for bundled CJS packages: `banner.js` defines `require` from `createRequire(import.meta.url)` under the private alias `__cjsRequire`.
 * - `define` spreads `ResolveDefines(process.env)` and sets `process.env.NODE_ENV` to the inherited value or `development`/`production` from `Environment.On`.
 * - `Environment.On` controls `drop`, `keepNames`, `logLevel`, `minify`, and `sourcemap`; `legalComments` is always `"none"`, `treeShaking` always `true`.
 *
 * ## Limits
 *
 * - Does not clean `outdir` before building (`Environment.Clean` is not read here).
 * - Assumes no native `.node` bindings: any native dependency would break the inlined bundle.
 * - Relies on `ResolveDefines` from `@codeeditorland/wind/Configuration/Defines.js` and on `tsconfig.json` in the working directory.
 *
 * Because: the bundle is deployed inside the .app at `Contents/Resources/Cocoon/Target/Bootstrap/Implementation/Cocoon/Main.js`, where no `node_modules` directory exists.
 */

import { ResolveDefines } from "@codeeditorland/wind/Configuration/Defines.js";

import type { BuildOptions } from "esbuild";

import {
	BuildMode,
	BundleTarget,
	ContentVariant,
	HostingFor,
	TransportFor,
} from "../../../Variants.js";

import * as Environment from "../../Constant/Environment/Constant.js";

/** Selected content-variant entry and output paths for this build. */
const Variant = BundleTarget(process.env);

/** `BuildOptions` for the self-contained Bootstrap bundle. */
const BootstrapConfig: BuildOptions = {

	// CJS packages bundled into ESM use esbuild's __require2 shim which throws
	// "Dynamic require of X is not supported" unless a real `require` is in
	// scope. Banner injects createRequire so all CJS require() calls resolve.
	// Use a private alias to avoid clashing with bundled CJS modules that
	// also `import { createRequire } from "module"` at the top level.
	banner: {
		js: "import { createRequire as __cjsRequire } from 'module';\nconst require = __cjsRequire(import.meta.url);\n",
	},

	bundle: true,

	color: true,

	define: {
		...ResolveDefines(process.env),

		__LAND_COCOON_BUILD__: JSON.stringify(BuildMode(process.env)),

		__LAND_COCOON_HOSTING__: JSON.stringify(HostingFor().Name),

		__LAND_COCOON_TRANSPORT__: JSON.stringify(TransportFor().Name),

		__LAND_COCOON_VARIANT__: JSON.stringify(ContentVariant(process.env)),

		"process.env.NODE_ENV": JSON.stringify(
			process.env["NODE_ENV"] ||
				(Environment.On ? "development" : "production"),
		),
	},

	drop: Environment.On ? [] : ["debugger"],

	entryPoints: [Variant.Entry],

	// Only Node.js built-ins and host stubs - everything else is inlined.
	external: ["node:*", "vscode", "electron"],

	format: "esm",

	keepNames: Environment.On,

	legalComments: "none",

	loader: {
		".json": "json",
	},

	logLevel: Environment.On ? "debug" : "info",

	minify: !Environment.On,

	// outdir + outbase instead of outfile to avoid the outfile/outdir conflict
	// when deepmerged into @playform/build's default config (which has outdir).
	// With outbase = "Source/Bootstrap/Implementation/Cocoon", the single entry
	// point Main.ts maps to outdir/Main.js. `BundleTarget` keeps the same paths
	// for Main/Child and maps Bridge/Hooks to their own Target directories.
	outbase: Variant.Outbase,

	outdir: Variant.Outdir,

	platform: "node",

	sourcemap: Environment.On,

	target: "esnext",

	treeShaking: true,

	// The shared vocabulary comes from `Common/.../Build/Define.rs`; the
	// Node-side `process.env.NODE_ENV` mirror stays here because it names a
	// Node global, not a bundler define in the shared table.
	tsconfig: "tsconfig.json",

	write: true,
};

export default BootstrapConfig;
