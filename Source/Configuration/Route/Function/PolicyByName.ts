/**
 * # Cocoon/Source/Configuration/Route/Function/PolicyByName.ts: policy row for a named route.
 *
 * @module Configuration/Route/Function/PolicyByName
 */

import RoutePolicies from "../Value/RoutePolicies.js";

import type RelayPolicy from "../Interface/RelayPolicy.js";

/** Policy row for a named route, if the table declares one. */
export default (Name: string): RelayPolicy | undefined => {

	return RoutePolicies.find(([Each]) => Each === Name)?.[1];
};
