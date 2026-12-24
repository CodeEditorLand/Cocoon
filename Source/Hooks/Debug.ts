/**
 * # Cocoon/Source/Hooks/Debug.ts: optional DebugServer hook.
 *
 * @module Hooks/Debug
 *
 * ## Contract
 *
 * - `Register(Hooks) -> void`: forwards to `Debug/Server` `RegisterHooks` only
 *   when `HooksEnabled("Debug")` is true; otherwise a no-op.
 * - `Start() -> number | null`: forwards to `Debug/Server` `Start` only when
 *   `HooksEnabled("Debug")` is true; otherwise returns `null`.
 * - `Stop() -> Promise<void>`: forwards to `Debug/Server` `Stop` only when enabled.
 *
 * ## Limits
 *
 * - Wraps `Debug/Server`; the `DebugServer` env gate still lives there
 *   (`Start` returns `null` unless `DebugServer=cocoon|both`).
 *
 * The implementation lives in `Hooks/Debug/`; this module is the compatibility
 * barrel re-exporting the functions.
 */

export { default as Register } from "./Debug/Function/Register.js";

export { default as Start } from "./Debug/Function/Start.js";

export { default as Stop } from "./Debug/Function/Stop.js";
