/**
 * # Cocoon/Source/Configuration/Route/Value/RemotePolicy.ts: remote route policy.
 *
 * @module Configuration/Route/Value/RemotePolicy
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
