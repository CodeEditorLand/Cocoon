/**
 * # Cocoon/Source/Configuration/Route/Value/RoutePolicyMap.ts: index over the named route policy rows.
 *
 * @module Configuration/Route/Value/RoutePolicyMap
 *
 * ## Contract
 *
 * - `RoutePolicyMap`: `ReadonlyMap<string, RelayPolicy>` keyed by
 *   `Row.Body.Name` over `RoutePolicyRows`, indexed once at module load so
 *   `PolicyOf`/`PolicyByName` do one map lookup per call instead of a linear
 *   scan.
 *
 * ## Limits
 *
 * - Holds only the named route policy rows projected from `RoutePolicies`; it
 *   does not read the environment.
 * - Read-only map; callers must not mutate it.
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";
import { RoutePolicyRows } from "./RoutePolicies.js";

/**
 * The named route policy rows indexed once at module load. `PolicyOf` and
 * `PolicyByName` run on every relayed request/notification, so a linear scan
 * of the policy table per call is replaced by one Map lookup.
 */
const RoutePolicyMap: ReadonlyMap<string, RelayPolicy> = new Map(
	RoutePolicyRows.map((Row): [string, RelayPolicy] => [
		Row.Body.Name,

		Row.Body.Policy,
	]),
);

export default RoutePolicyMap;
