/**
 * # Cocoon/Source/Configuration/Route/Function/PolicyFromEnv.ts: resolves the Relay policy from the environment.
 *
 * @module Configuration/Route/Function/PolicyFromEnv
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

import PolicyOf from "./PolicyOf.js";

import RouteFromEnv from "./RouteFromEnv.js";

/** Resolves the Relay policy from the environment. */
export default (Env: NodeJS.ProcessEnv = process.env): RelayPolicy => {

	return PolicyOf(RouteFromEnv(Env));
};
