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
 */

/** Closed set of optional hook names. */
export const HookNames = ["Telemetry", "Debug", "DevLog"] as const;

/** Optional hook name. */
export type HookName = (typeof HookNames)[number];

/** Whether an optional hook is enabled for the current process. */
export function HooksEnabled(
	Name: HookName,

	Env: NodeJS.ProcessEnv = process.env,
): boolean {

	const Raw = Env["LAND_COCOON_HOOKS"]?.trim();

	if (!Raw) return true;

	if (Raw.toLowerCase() === "none") return false;

	return Raw.split(",")
		.map((Each) => Each.trim().toLowerCase())
		.includes(Name.toLowerCase());
}
