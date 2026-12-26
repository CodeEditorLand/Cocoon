/**
 * # Cocoon/Source/Configuration/Route/Value/DisabledPolicy.ts: disabled route policy.
 *
 * @module Configuration/Route/Value/DisabledPolicy
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

/** Disabled policy: Vine gRPC is not in the route path. */
const DisabledPolicy: RelayPolicy = {

	LoopbackOnly: true,

	RequireToken: true,

	TLS: "Optional",

	Transport: "Disabled",
};

export default DisabledPolicy;
