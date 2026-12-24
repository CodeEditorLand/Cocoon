/**
 * # Cocoon/Source/Configuration/Route/Type/RelayTransport.ts: transport mode of one route policy.
 *
 * @module Configuration/Route/Type/RelayTransport
 */

/** Transport mode of one route policy (mirrors Vine `Route::Transport`). */
type Type = "Disabled" | "Loopback" | "Bridge" | "Remote";

export type { Type as default };
