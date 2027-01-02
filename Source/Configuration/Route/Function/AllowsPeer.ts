/**
 * # Cocoon/Source/Configuration/Route/Function/AllowsPeer.ts: whether a host may be connected under a policy.
 *
 * @module Configuration/Route/Function/AllowsPeer
 *
 * ## Contract
 *
 * - `Fn(Policy: RelayPolicy, Host: string) -> boolean`: whether `Host` may be
 *   connected under `Policy`: loopback hosts always; otherwise only
 *   `Transport="Remote"`, `TLS="Required"` and `!LoopbackOnly`.
 * - Uses `IsLoopback(Host)` for the loopback exception.
 *
 * ## Limits
 *
 * - Pure predicate over the policy and host; it does not read the environment
 *   or probe the peer.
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
