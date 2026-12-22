/**
 * # Cocoon/Source/ESBuild.ts: standalone ESBuild options for the Cocoon Configuration build.
 *
 * @module ESBuild
 *
 * ## Contract
 *
 * - `default` (`BuildOptions`): `bundle: false`, `format: "esm"`, `platform: "node"`, `target: "esnext"`, `outbase: "Source/Configuration"`, `outdir: "Configuration"`, `.json`/`.sh` loaded as `copy`; the flags are read locally from `process.env`.
 * - `Clean`, `Meta`, `On`: re-exported from `Configuration/ESBuild/Constant/Environment/Constant.ts` (single owner): `Clean=true` removes `outdir` on start, `Meta=true` sets `metafile`, `On` (`NODE_ENV=development` or `TAURI_ENV_DEBUG=true`) selects development mode (`sourcemap`, `keepNames`, `legalComments: "inline"`, `logLevel: "debug"`).
 * - `sep`, `posix`: re-exported from `node:path` after a top-level `await import`.
 *
 * ## Limits
 *
 * - Overlaps `Configuration/ESBuild/Config/Base/Config.ts`; it differs in `bundle: false`, `logLevel: "silent"` when not `On`, and `metafile: Meta` instead of `metafile: On`.
 * - `Meta` is not used by the other ESBuild configs (only this standalone Configuration build).
 * - Cast `satisfies BuildOptions as BuildOptions` still lets the `// @ts-ignore` plugin `setup` signature go unchecked.
 */

import type { BuildOptions } from "esbuild";

import {
	Clean,
	Meta,
	On,
} from "./Configuration/ESBuild/Constant/Environment/Constant.js";

export { Clean, Meta, On };

/** Standalone `BuildOptions` for the Configuration build. */
export default {
	assetNames: "Asset/[name]-[hash]",

	bundle: false,

	color: true,

	drop: On ? [] : ["debugger"],

	format: "esm",

	ignoreAnnotations: !On,

	keepNames: On,

	legalComments: On ? "inline" : "none",

	loader: {
		".json": "copy",

		".sh": "copy",
	},

	logLevel: On ? "debug" : "silent",

	metafile: Meta,

	minify: !On,

	outbase: "Source/Configuration",

	outdir: "Configuration",

	platform: "node",

	plugins: [
		{
			name: "Target",

			// @ts-ignore
			setup({ onStart, initialOptions: { outdir } }) {
				switch (true) {
					case Clean === true:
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

	sourcemap: On,

	target: "esnext",

	tsconfig: "tsconfig.json",

	write: true,
} satisfies BuildOptions as BuildOptions;

/** `node:path` separators re-exported for callers of this config. */
export const { sep, posix } = await import("node:path");
