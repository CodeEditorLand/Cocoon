/**
 * # Cocoon/Source/Configuration/ESBuild/Config/Base/Config.ts: base ESBuild options shared by the Cocoon build configs.
 *
 * @module Base/Config
 *
 * ## Contract
 *
 * - `default` (`BuildOptions`): base options - `format: "esm"`, `platform: "node"`, `target: "esnext"`, `outbase: "Source/Configuration"`, `outdir: "Configuration"`, `tsconfig: "tsconfig.json"`, `.json`/`.sh` loaded as `copy`.
 * - `Environment.On` selects development mode: `sourcemap`, `keepNames`, `metafile`, `legalComments: "inline"`, `logLevel: "debug"`, no `drop`; when false: `minify`, `drop: ["debugger"]`, `ignoreAnnotations`, `legalComments: "none"`.
 * - `Environment.Bundle` sets `bundle`; `Environment.Clean === true` registers an `onStart` hook that removes `outdir` recursively (mechanism: `switch (true)` on `Clean === true`).
 *
 * ## Limits
 *
 * - Cast `as unknown as BuildOptions` erases type checking of the object literal; the `// @ts-ignore` on `setup` silences the plugin signature mismatch.
 * - Removal failures are logged with `console.log` and swallowed.
 * - Does not resolve `tsconfig.json` or verify that `outdir` exists; a falsy `outdir` skips removal.
 */

import type { BuildOptions } from "esbuild";

import * as Environment from "../../Constant/Environment/Constant.js";

/** Base `BuildOptions` for the Cocoon Configuration build. */
export default {
	assetNames: "Asset/[name]-[hash]",

	bundle: Environment.Bundle,

	color: true,

	drop: Environment.On ? [] : ["debugger"],

	format: "esm",

	ignoreAnnotations: !Environment.On,

	keepNames: Environment.On,

	legalComments: Environment.On ? "inline" : "none",

	loader: {
		".json": "copy",

		".sh": "copy",
	},

	logLevel: Environment.On ? "debug" : "info",

	metafile: Environment.On,

	minify: !Environment.On,

	outbase: "Source/Configuration",

	outdir: "Configuration",

	platform: "node",

	plugins: [
		{
			name: "Target",

			// @ts-ignore
			setup({ onStart, initialOptions: { outdir } }) {
				switch (true) {
					case Environment.Clean === true:
						onStart(async () => {
							try {
								if (!outdir) return;

								const { readdir, rm } =
									await import("node:fs/promises");

								const { join } = await import("node:path");

								// `Configuration/Generated/` is the Water-owned
								// tracked tree (`MainContext.ts` + `.Water_Emit.json`),
								// an input, not build output: clean only the compiled
								// entries beside it.
								for (const Entry of await readdir(outdir)) {
									if (Entry === "Generated") continue;

									await rm(join(outdir, Entry), {
										force: true,

										recursive: true,
									});
								}
							} catch (_Error) {
								console.log(_Error);
							}
						});

						break;

					default:
						break;
				}
			},
		},
	],

	sourcemap: Environment.On,

	target: "esnext",

	tsconfig: "tsconfig.json",

	write: true,
} as unknown as BuildOptions;
