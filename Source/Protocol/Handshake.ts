/**
 * # Cocoon/Source/Protocol/Handshake.ts: ext-host handshake state machine.
 *
 * @module Protocol/Handshake
 *
 * ## Contract
 *
 * - `Phase`: `"wait-ready"` -> `"wait-initialized"` -> `"rpc"` (one-way).
 * - `CreateHandshake(Hooks, Options?) -> Handshake`: `OnMessage(Message)` advances only on
 *   the matching message for the current phase:
 *   - `wait-ready` + `Hooks.IsReady(Message)` -> `wait-initialized` and
 *     `Hooks.SendInitData()` once;
 *   - `wait-initialized` + `Hooks.IsInitialized(Message)` -> `rpc` and
 *     `Hooks.StartRPC()` once;
 *   - any other message, including out-of-order or duplicate signals, is
 *     ignored.
 * - `MUST` call `SendInitData` and `StartRPC` at most once per handshake; once
 *   in `rpc`, no hook is called again.
 * - `Phase() -> Phase`: current phase for diagnostics/tests.
 * - Optional `{ TimeoutMs?, OnTimeout? }`: a positive `TimeoutMs` starts one
 *   timer when the handshake is created; it is cleared when the handshake
 *   reaches `rpc` or `Dispose()` is called, and otherwise calls `OnTimeout`
 *   once. `DefaultHandshakeTimeoutMs` (30000) is the value
 *   `Bootstrap/Cocoon/Port` uses unless the caller overrides it.
 *
 * ## Limits
 *
 * - Does not decode `MessageType` itself; the caller supplies `IsReady` and
 *   `IsInitialized` from the Rest output `extensionHostProtocol.js`.
 * - No timeout is armed unless `TimeoutMs > 0`; a timed-out handshake stays in
 *   its current phase and the caller owns rejection/transport cleanup.
 *
 * The implementation lives in `Protocol/Handshake/`; this module is the
 * compatibility barrel re-exporting the types, value and function.
 */

export type { default as Phase } from "./Handshake/Type/Phase.js";

export type { default as HandshakeHooks } from "./Handshake/Interface/HandshakeHooks.js";

export type { default as Handshake } from "./Handshake/Interface/Handshake.js";

export { default as DefaultHandshakeTimeoutMs } from "./Handshake/Value/DefaultHandshakeTimeoutMs.js";

export type { default as HandshakeOptions } from "./Handshake/Interface/HandshakeOptions.js";

export { default as CreateHandshake } from "./Handshake/Function/CreateHandshake.js";
