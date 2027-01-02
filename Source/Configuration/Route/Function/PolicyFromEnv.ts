/**
 * # Cocoon/Source/Configuration/Route/Function/PolicyFromEnv.ts: resolves the Relay policy from the environment.
 *
 * @module Configuration/Route/Function/PolicyFromEnv
 *
 * ## Contract
 *
 * - `Fn(Env?: NodeJS.ProcessEnv) -> RelayPolicy`: for the default process
 *   environment the precompiled `__LAND_COCOON_POLICY__` baked by the bundle
 *   plan when it is an object; otherwise `PolicyOf(RouteFromEnv(Env))`.
 * - An explicit `Env` different from `ReadEnvironment()` always resolves
 *   live.
 *
 * ## Limits
 *
 * - Only the bundle-baked policy shortcut skips environment reads; the live
 *   path reads the route record through `RouteFromEnv` and infers the policy
 *   through `PolicyOf`.
 */

import { ReadEnvironment } from "@codeeditorland/common/Generated/EnvironmentRegistry/Reader.js";

import type RelayPolicy from "../Interface/RelayPolicy.js";
import PolicyOf from "./PolicyOf.js";
import RouteFromEnv from "./RouteFromEnv.js";

declare const __LAND_COCOON_POLICY__: RelayPolicy | undefined;

/** Resolves the Relay policy from the environment. */
export default (Env?: NodeJS.ProcessEnv): RelayPolicy => {
	// Bundled builds carry the policy the bundle plan already derived from the
	// same environment; tests and explicit environments resolve it live.
	if (
		(Env === undefined || Env === ReadEnvironment()) &&
		typeof __LAND_COCOON_POLICY__ === "object"
	) {
		return __LAND_COCOON_POLICY__;
	}

	return PolicyOf(RouteFromEnv(Env));
};
