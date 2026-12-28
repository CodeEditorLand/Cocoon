/**
 * # Cocoon/Source/Configuration/Route/Value/LoopbackPolicy.ts: loopback route policy.
 *
 * @module Configuration/Route/Value/LoopbackPolicy
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

/** Loopback policy: token required, TLS optional, loopback only. */
const LoopbackPolicy: RelayPolicy = {

	LoopbackOnly: true,

	RequireToken: true,

	TLS: "Optional",

	Transport: "Loopback",
};

export default LoopbackPolicy;
