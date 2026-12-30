/**
 * # Cocoon/Source/Configuration/Route/Function/PolicyByName.ts: policy row for a named route.
 *
 * @module Configuration/Route/Function/PolicyByName
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

import RoutePolicyMap from "../Value/RoutePolicyMap.js";

/** Policy row for a named route, if the table declares one. */
export default (Name: string): RelayPolicy | undefined => {

	return RoutePolicyMap.get(Name);
};
