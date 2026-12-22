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
 */

import { CocoonDevLog } from "../Services/Dev/Log.js";

import { HooksEnabled } from "./Enabled.js";

/** Whether the optional DevLog hook is enabled. */
export function Enabled(): boolean {

	return HooksEnabled("DevLog");
}

/** Emits one dev-log line when the optional DevLog hook is enabled. */
export function Log(Tag: string, Message: string, Detail?: unknown): void {

	if (!Enabled()) return;

	CocoonDevLog(Tag, Message, Detail);
}
