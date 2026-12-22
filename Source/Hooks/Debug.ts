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
 */

import {
	RegisterHooks,
	Start as StartDebug,
	Stop as StopDebug,
	type CommandHooks,
} from "../Debug/Server.js";

import { HooksEnabled } from "./Enabled.js";

/** Registers debug hooks when the optional Debug hook is enabled. */
export function Register(Hooks: CommandHooks): void {

	if (!HooksEnabled("Debug")) return;

	RegisterHooks(Hooks);
}

/** Starts the debug server when the optional Debug hook is enabled. */
export function Start(): number | null {

	if (!HooksEnabled("Debug")) return null;

	return StartDebug();
}

/** Stops the debug server when the optional Debug hook is enabled. */
export function Stop(): Promise<void> {

	if (!HooksEnabled("Debug")) return Promise.resolve();

	return StopDebug();
}
