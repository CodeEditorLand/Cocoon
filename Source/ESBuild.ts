/**
 * # Cocoon/Source/ESBuild.ts: standalone ESBuild options for the Cocoon Configuration build.
 *
 * @module ESBuild
 *
 * ## Contract
 *
 * - `default` (`BuildOptions`): `bundle: false`, `format: "esm"`, `platform: "node"`, `target: "esnext"`, `outbase: "Source/Configuration"`, `outdir: "Configuration"`, `.json`/`.sh` loaded as `copy`; the flags are read locally from `process.env`.
 * - `Clean`, `Meta`, `On`: `Clean=true` removes `outdir` on start, `Meta=true` sets `metafile`, `On` (`NODE_ENV=development` or `TAURI_ENV_DEBUG=true`) selects development mode (`sourcemap`, `keepNames`, `legalComments: "inline"`, `logLevel: "debug"`).
 * - `sep`, `posix`: re-exported from `node:path` after a top-level `await import`.
 *
 * ## Limits
 *
 * - Overlaps `Configuration/ESBuild/Config/Base/Config.ts`; it differs in `bundle: false`, `logLevel: "silent"` when not `On`, and `metafile: Meta` instead of `metafile: On`.
 * - Does not use `Constant/Environment/Constant.ts`; the flags are read here independently.
 * - Cast `satisfies BuildOptions as BuildOptions` still lets the `// @ts-ignore` plugin `setup` signature go unchecked.
 */

import type { BuildOptions } from "esbuild";

/** Clean mode: `Clean=true` removes `outdir` before building. */
export const Clean = process.env["Clean"] === "true";

/** Metafile mode: `Meta=true` writes the esbuild metafile. */
export const Meta = process.env["Meta"] === "true";

/** Development mode: `NODE_ENV=development` or `TAURI_ENV_DEBUG=true`. */
export const On =
	process.env["NODE_ENV"] === "development" ||
	process.env["TAURI_ENV_DEBUG"] === "true";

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
								outdir
									? await (
											await import("node:fs/promises")
										).rm(outdir, {
											recursive: true,
										})
									: {};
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
