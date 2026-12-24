/**
 * # Cocoon/Source/Hooks/Enabled.ts: optional hook selection.
 *
 * @module Hooks/Enabled
 *
 * ## Contract
 *
 * - `HooksEnabled(Name) -> boolean`: `true` when `LAND_COCOON_HOOKS` is unset
 *   or empty (all hooks enabled, preserving the default), `false` when it is
 *   `none`, otherwise `true` only when the comma-separated list contains
 *   `Name` (case-insensitive).
 * - `HookNames`: the closed set of optional hook names (`Telemetry`, `Debug`,
 *   `DevLog`).
 *
 * ## Limits
 *
 * - Selection only; each hook module owns its own environment gates
 *   (`Emit`/`Capture`/`NODE_ENV`, `DebugServer`, `Trace`/`Mend`).
 *
 * The implementation lives in `Hooks/Enabled/`; this module is the
 * compatibility barrel re-exporting the value, type and function.
 */

export { default as HookNames } from "./Enabled/Value/HookNames.js";

export type { default as HookName } from "./Enabled/Type/HookName.js";

export { default as HooksEnabled } from "./Enabled/Function/HooksEnabled.js";
