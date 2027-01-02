/**
 * # Cocoon/Source/Configuration/Route/Type/RelayTransport.ts: transport mode of one route policy.
 *
 * @module Configuration/Route/Type/RelayTransport
 *
 * ## Contract
 *
 * - `RelayTransport = "Disabled" | "Loopback" | "Bridge" | "Remote"`: the
 *   closed transport mode set of one route policy (mirrors Vine
 *   `Route::Transport`).
 *
 * ## Limits
 *
 * - Type-only module: compiled JavaScript is `export {}`; it carries no
 *   runtime values.
 */

/** Transport mode of one route policy (mirrors Vine `Route::Transport`). */
type TypeRelayTransport = "Disabled" | "Loopback" | "Bridge" | "Remote";

export type { TypeRelayTransport as default };
