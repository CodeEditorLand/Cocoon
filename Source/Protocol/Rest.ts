/**
 * # Cocoon/Source/Protocol/Rest.ts: Rest output resolution boundary.
 *
 * @module Protocol/Rest
 *
 * ## Contract
 *
 * - `Entry` is the relative extension-host entry every candidate must contain
 *   (`vs/workbench/api/node/extensionHostProcess.js`).
 * - `ResolveOut() -> string`: returns the first candidate holding `Entry` from
 *   `LAND_VSCODE_OUT`, the resolved `@codeeditorland/rest` package, and the
 *   relative `Rest/Target/Microsoft/VSCode/out` / `Static/Application` paths.
 * - Refuses a missing Rest output with `Rest output not found; set
 *   LAND_VSCODE_OUT` and the tried candidates (mechanism: `throw new Error`).
 * - `MUST` prefer an explicit `LAND_VSCODE_OUT` over every derived candidate.
 *
 * ## Limits
 *
 * - Does not verify the output is a complete Rest build beyond `Entry`.
 * - Resolves `@codeeditorland/rest` from this module's URL, not the caller's.
 *
 * The implementation lives in `Protocol/Rest/`; this module is the
 * compatibility barrel re-exporting the value and function.
 */

export { default as Entry } from "./Rest/Value/Entry.js";

export { default as ResolveOut } from "./Rest/Function/ResolveOut.js";
