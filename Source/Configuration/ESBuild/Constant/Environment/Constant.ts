/**
 * # Cocoon/Source/Configuration/ESBuild/Constant/Environment/Constant.ts: build-mode flags read from `process.env`.
 *
 * @module Constant/Environment/Constant
 *
 * ## Contract
 *
 * - `On`: `true` when `NODE_ENV` is `"development"` or `TAURI_ENV_DEBUG` is `"true"`; selects development mode in the ESBuild configs.
 * - `Clean`: `true` only when `Clean` is `"true"`; requests `outdir` removal before the build.
 * - `Bundle`: `true` only when `Bundle` is `"true"`; enables bundling in the Target config.
 * - `Compile`: `true` only when `Compile` is `"true"`; enables the post-build Compile plugin in the Target config.
 * - `Meta`: `true` only when `Meta` is `"true"`; enables esbuild metafile output in the standalone Configuration build.
 *
 * ## Limits
 *
 * - Flags are read once at module load; later environment changes are not observed.
 * - Only the exact strings `"true"` (and `"development"` for `On`) are accepted; no validation or default.
 */

/** Development mode: `NODE_ENV=development` or `TAURI_ENV_DEBUG=true`. */
export const On =
	process.env["NODE_ENV"] === "development" ||
	process.env["TAURI_ENV_DEBUG"] === "true";

/** Clean mode: `Clean=true` removes `outdir` before building. */
export const Clean = process.env["Clean"] === "true";

/** Bundle mode: `Bundle=true` enables bundling in the Target config. */
export const Bundle = process.env["Bundle"] === "true";

/** Compile mode: `Compile=true` enables the post-build Compile plugin. */
export const Compile = process.env["Compile"] === "true";

/** Metafile mode: `Meta=true` writes the esbuild metafile. */
export const Meta = process.env["Meta"] === "true";
