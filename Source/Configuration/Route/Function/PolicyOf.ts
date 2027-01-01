/**
 * # Cocoon/Source/Configuration/Route/Function/PolicyOf.ts: resolves the Relay policy for one route record.
 *
 * @module Configuration/Route/Function/PolicyOf
 *
 * ## Contract
 *
 * - `Fn(RouteRecord) -> RelayPolicy`: the named `RoutePolicies` row first, else
 *   dimension inference: `Workbench=Server` or
 *   `ExtensionHost=None|WebWorker|GroveWASM` -> `DisabledPolicy`;
 *   `Workbench=RemoteWeb` -> `RemotePolicy`; `Transport=Bridge` ->
 *   `BridgePolicy`; else `LoopbackPolicy` (mirrors Vine `Route::Policy_Of`).
 * - `DisabledPolicy.Transport = "Disabled"` is the Vine gRPC relay policy
 *   ("Vine gRPC is not in the route path"), not a GroveWASM availability flag:
 *   a `GroveWASM` route launches Mountain's Grove sidecar (`Spawns_Grove`,
 *   `GroveManagement::LaunchAndManageGroveSideCar`, `ExtensionHostGrove`
 *   feature) instead of Cocoon's Node relay, so no Cocoon relay is in the
 *   path. Mountain `Extension_Host_Available` owns host availability (true)
 *   and the canonical `Common::Domain::Route::Routes` descriptor keeps these
 *   rows `Disabled` pending the runtime Grove launch probe.
 *
 * ## Limits
 *
 * - Pure over the record dimensions; it does not read the environment or probe
 *   host availability.
 */

import type RelayPolicy from "../Interface/RelayPolicy.js";

import type RouteRecord from "../Interface/RouteRecord.js";

import BridgePolicy from "../Value/BridgePolicy.js";

import DisabledPolicy from "../Value/DisabledPolicy.js";

import LoopbackPolicy from "../Value/LoopbackPolicy.js";

import RemotePolicy from "../Value/RemotePolicy.js";

import RoutePolicyMap from "../Value/RoutePolicyMap.js";

/** Resolves the Relay policy for one route record (Vine `Route::Policy_Of`). */
export default (Record: RouteRecord): RelayPolicy => {
	const Named = RoutePolicyMap.get(Record.Route);

	if (Named) return Named;

	if (
		// `Disabled` is the Vine gRPC relay policy, not host availability:
		// `GroveWASM` routes run Mountain's Grove sidecar, not Cocoon's Node
		// relay, so the relay is not in the path.
		Record.Workbench === "Server" ||
		["None", "WebWorker", "GroveWASM"].includes(Record.ExtensionHost)
	) {
		return DisabledPolicy;
	}

	if (Record.Workbench === "RemoteWeb") return RemotePolicy;

	if (Record.Transport === "Bridge") return BridgePolicy;

	return LoopbackPolicy;
};
