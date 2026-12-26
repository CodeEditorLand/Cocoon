/**
 * # Cocoon/Source/Configuration/Route/Value/BridgePolicy.ts: bridge route policy.
 *
 * @module Configuration/Route/Value/BridgePolicy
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
