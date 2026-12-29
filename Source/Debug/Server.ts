/**
 * # Cocoon/Source/Debug/Server.ts: Cocoon-layer inspection HTTP server.
 *
 * @module Cocoon/Debug/Server
 *
 * ## Contract
 *
 * - `Start() -> number | null`: binds `127.0.0.1` on `DebugServerPortCocoon` (default `9934`, `0` = ephemeral) when `DebugServer` parses to `cocoon` or `both`; returns the configured port or `null`; idempotent while an instance exists.
 * - `Ready() -> Promise<number>`: resolves the actual bound port once listening (`Debug:Server:NotStarted` when not started; `Debug:Server:Listen:<code>` and instance cleared on a listen error such as `EADDRINUSE`).
 * - `Stop() -> Promise<void>`: closes the listener (drops keep-alive connections first) and clears the instance; resolves when closed.
 * - `RegisterHooks(Next: CommandHooks) -> void`: merges `ListCommands`/`ExecuteCommand`/`ListExtensions`/`Health` hooks.
 * - `GET /health`, `/layers`, `/extensions`, `/commands`, `/processes` and `POST /execute`, `/command` respond with JSON; `/health` carries `bridge` from `(await Hooks.Health?.()) ?? null` (the hook may be synchronous or async) and `build` from `Configuration/Variants.Compiled()` (build-time defines with runtime fallback); unknown routes answer `404`.
 * - Refuses `/execute` with no `js` or an unsupported `target`, `/command` with no `id`, and `/command` without an `ExecuteCommand` hook (mechanism: 400/503 JSON responses).
 * - Refuses to listen when `DebugServer` is unset, `0`, `false`, `off`, `no`, `1`, `true`, `on`, `yes`, `mountain`, `m`, `native`, or `rust` (mechanism: `ParseMode`/`CocoonEnabled`).
 * - `MUST` bind loopback only and answer every request as `application/json`.
 *
 * ## Limits
 *
 * - Does not gate on `NODE_ENV`: `Start()` has no production guard, so only the `DebugServer` value decides whether the listener starts.
 * - `Start()` stays synchronous; callers that need readiness or the ephemeral bound port await `Ready()`; `Stop()` awaits `close()`.
 * - `/execute` runs indirect `eval` in the Cocoon process with no timeout or isolation; the accepted `target` values (`extension-host`, `eh`, `cocoon`) all evaluate in the same process.
 * - `/extensions` and `/commands` return empty lists with `source: "unavailable"` until hooks are registered; malformed JSON bodies are treated as `{}`.
 *
 * The implementation lives in `Debug/Server/`; this module is the compatibility
 * barrel re-exporting the interface and functions.
 */

export type { default as CommandHooks } from "./Server/Interface/CommandHooks.js";

export { default as RegisterHooks } from "./Server/Function/RegisterHooks.js";

export { default as Start } from "./Server/Function/Start.js";

export { default as Ready } from "./Server/Function/Ready.js";

export { default as Stop } from "./Server/Function/Stop.js";
