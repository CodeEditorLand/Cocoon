/**
 * # Cocoon/Source/Configuration/Route/Value/RemotePolicy.ts: remote route policy.
 *
 * @module Configuration/Route/Value/RemotePolicy
 *
 * ## Contract
 *
 * - `RemotePolicy`: the remote route policy value (`Transport: "Remote"`,
 *   `LoopbackOnly: false`, `RequireToken: true`, `TLS: "Required"`):
 *   non-loopback gRPC with token and TLS required.
 *
 * ## Limits
 *
 * - One shared constant value; callers must not mutate it.
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

/** Remote policy: non-loopback gRPC with token and TLS required. */
const RemotePolicy: RelayPolicy = {
	LoopbackOnly: false,

	RequireToken: true,

	TLS: "Required",

	Transport: "Remote",
};

export default RemotePolicy;
