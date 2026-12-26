/**
 * # Cocoon/Source/Configuration/Route/Function/SpawnsCocoon.ts: whether the route spawns the Cocoon sidecar.
 *
 * @module Configuration/Route/Function/SpawnsCocoon
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route spawns the Cocoon extension-host sidecar. */
export default (Record: RouteRecord): boolean => {

	return (
		Record.ExtensionHost === "CocoonNode" ||
		Record.ExtensionHost === "CocoonInProcess"
	);
};
