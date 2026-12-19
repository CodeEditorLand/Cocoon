/**
 * # Cocoon/Source/Configuration/ESBuild/Bootstrap.ts: re-export of the self-contained Bootstrap ESBuild config.
 *
 * @module Bootstrap
 *
 * ## Contract
 *
 * - `default` (re-export): the `BuildOptions` object from `Config/Bootstrap/Config.ts` for the Bootstrap bundle.
 *
 * ## Limits
 *
 * - Nothing at this level: re-export only; `Config/Bootstrap/Config.ts` owns the options and their invariants.
 */

export { default } from "./Config/Bootstrap/Config.js";
