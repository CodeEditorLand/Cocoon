/**
 * # Cocoon/Source/Configuration/Route/Value/BridgePolicy.ts: bridge route policy.
 *
 * @module Configuration/Route/Value/BridgePolicy
 *
 * ## Contract
 *
 * - `BridgePolicy`: the bridge route policy value (`Transport: "Bridge"`,
 *   `LoopbackOnly: true`, `RequireToken: true`, `TLS: "Optional"`): a generic
 *   envelope hop on loopback.
 *
 * ## Limits
 *
 * - One shared constant value; callers must not mutate it.
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

/** Bridge policy: generic envelope hop on loopback. */
const BridgePolicy: RelayPolicy = {
	LoopbackOnly: true,

	RequireToken: true,

	TLS: "Optional",

	Transport: "Bridge",
};

export default BridgePolicy;
