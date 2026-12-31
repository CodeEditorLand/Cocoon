/**
 * # Cocoon/Source/Configuration/Route/Type/RelayTransport.ts: transport mode of one route policy.
 *
 * @module Configuration/Route/Type/RelayTransport
 */

/** Transport mode of one route policy (mirrors Vine `Route::Transport`). */
type TypeRelayTransport = "Disabled" | "Loopback" | "Bridge" | "Remote";

export type { TypeRelayTransport as default };
