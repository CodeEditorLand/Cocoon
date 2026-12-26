/**
 * # Cocoon/Source/Configuration/Route/Function/PolicyOf.ts: resolves the Relay policy for one route record.
 *
 * @module Configuration/Route/Function/PolicyOf
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

import type RouteRecord from "../Interface/RouteRecord.js";

import BridgePolicy from "../Value/BridgePolicy.js";

import DisabledPolicy from "../Value/DisabledPolicy.js";

import LoopbackPolicy from "../Value/LoopbackPolicy.js";

import RemotePolicy from "../Value/RemotePolicy.js";

import RoutePolicies from "../Value/RoutePolicies.js";

/** Resolves the Relay policy for one route record (Vine `Route::Policy_Of`). */
export default (Record: RouteRecord): RelayPolicy => {

	const Named = RoutePolicies.find(([Name]) => Name === Record.Route);

	if (Named) return Named[1];

	if (
		Record.Workbench === "Server" ||
		["None", "WebWorker", "GroveWASM"].includes(Record.ExtensionHost)
	) {
		return DisabledPolicy;
	}

	if (Record.Workbench === "RemoteWeb") return RemotePolicy;

	if (Record.Transport === "Bridge") return BridgePolicy;

	return LoopbackPolicy;
};
