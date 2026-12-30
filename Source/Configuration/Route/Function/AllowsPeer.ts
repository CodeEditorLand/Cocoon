/**
 * # Cocoon/Source/Configuration/Route/Function/AllowsPeer.ts: whether a host may be connected under a policy.
 *
 * @module Configuration/Route/Function/AllowsPeer
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

import IsLoopback from "./IsLoopback.js";

/** Whether `Host` may be connected under `Policy`. */
export default (Policy: RelayPolicy, Host: string): boolean => {

	if (IsLoopback(Host)) return true;

	return (
		Policy.Transport === "Remote" &&
		Policy.TLS === "Required" &&
		!Policy.LoopbackOnly
	);
};
