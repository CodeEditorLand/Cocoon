/**
 * # Cocoon/Source/Configuration/Route/Type/RelayTLS.ts: TLS requirement of one route policy.
 *
 * @module Configuration/Route/Type/RelayTLS
 *
 * ## Contract
 *
 * - `RelayTLS = "Optional" | "Required"`: the closed TLS requirement set of
 *   one route policy (mirrors Vine `Route::TLS`).
 *
 * ## Limits
 *
 * - Type-only module: compiled JavaScript is `export {}`; it carries no
 *   runtime values.
 */

/** TLS requirement of one route policy (mirrors Vine `Route::TLS`). */
type TypeRelayTLS = "Optional" | "Required";

export type { TypeRelayTLS as default };
