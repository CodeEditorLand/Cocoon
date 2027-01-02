/**
 * # Cocoon/Source/Configuration/Route/Interface/RelayPolicy.ts: resolved transport and security policy.
 *
 * @module Configuration/Route/Interface/RelayPolicy
 *
 * ## Contract
 *
 * - `RelayPolicy`: the resolved transport and security policy shape for one
 *   route (`Transport`, `RequireToken`, `TLS`, `LoopbackOnly`), mirroring
 *   Vine `Route::Policy`.
 *
 * ## Limits
 *
 * - Type-only module: compiled JavaScript is `export {}`; it carries no
 *   runtime values.
 */

import type RelayTLS from "../Type/RelayTLS.js";
import type RelayTransport from "../Type/RelayTransport.js";

/** Resolved transport and security policy for one route (mirrors `Route::Policy`). */
export default interface RelayPolicy {
	readonly Transport: RelayTransport;

	readonly RequireToken: boolean;

	readonly TLS: RelayTLS;

	readonly LoopbackOnly: boolean;
}
