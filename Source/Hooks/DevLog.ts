/**
 * # Cocoon/Source/Hooks/DevLog.ts: optional DevLog hook.
 *
 * @module Hooks/DevLog
 *
 * ## Contract
 *
 * - `Log(Tag, Message, Detail?) -> void`: forwards to `Services/Dev/Log`
 *   `CocoonDevLog` only when `HooksEnabled("DevLog")` is true.
 * - `Enabled() -> boolean`: `HooksEnabled("DevLog")`.
 *
 * ## Limits
 *
 * - Wraps `Services/Dev/Log`; its `Trace` tag filter still decides whether a
 *   line is printed.
 *
 * The implementation lives in `Hooks/DevLog/`; this module is the
 * compatibility barrel re-exporting the functions.
 */

export { default as Enabled } from "./DevLog/Function/Enabled.js";

export { default as Log } from "./DevLog/Function/Log.js";
