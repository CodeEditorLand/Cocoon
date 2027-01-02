/**
 * # Cocoon/Source/Configuration/Route/Function/PolicyByName.ts: policy row for a named route.
 *
 * @module Configuration/Route/Function/PolicyByName
 *
 * ## Contract
 *
 * - `Fn(Name: string) -> RelayPolicy | undefined`: the `RoutePolicyMap` row
 *   for `Name`, or `undefined` when the table declares none.
 *
 * ## Limits
 *
 * - Pure map lookup over the named route policy rows.
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";
import RoutePolicyMap from "../Value/RoutePolicyMap.js";

/** Policy row for a named route, if the table declares one. */
export default (Name: string): RelayPolicy | undefined => {
	return RoutePolicyMap.get(Name);
};
