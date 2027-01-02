/**
 * # Cocoon/Source/Configuration/Route/Value/DisabledPolicy.ts: disabled route policy.
 *
 * @module Configuration/Route/Value/DisabledPolicy
 *
 * ## Contract
 *
 * - `DisabledPolicy`: the disabled route policy value (`Transport:
 *   "Disabled"`, `LoopbackOnly: true`, `RequireToken: true`, `TLS:
 *   "Optional"`): Vine gRPC is not in the route path.
 *
 * ## Limits
 *
 * - The `"Disabled"` transport is the Vine gRPC relay policy, not host
 *   availability; it does not disable Mountain or the extension host.
 * - One shared constant value; callers must not mutate it.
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
