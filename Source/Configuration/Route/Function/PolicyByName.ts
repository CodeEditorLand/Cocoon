/**
 * # Cocoon/Source/Configuration/Route/Function/PolicyByName.ts: policy row for a named route.
 *
 * @module Configuration/Route/Function/PolicyByName
 */

import RoutePolicyMap from "../Value/RoutePolicyMap.js";

import type RelayPolicy from "../Interface/RelayPolicy.js";

/** Policy row for a named route, if the table declares one. */
export default (Name: string): RelayPolicy | undefined => {

	return RoutePolicyMap.get(Name);
};
