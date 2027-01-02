/**
 * # Cocoon/Source/Configuration/Route/Function/SpawnsCocoon.ts: whether the route spawns the Cocoon sidecar.
 *
 * @module Configuration/Route/Function/SpawnsCocoon
 *
 * ## Contract
 *
 * - `Fn(Record: RouteRecord) -> boolean`: `true` when `ExtensionHost` is
 *   `CocoonNode` or `CocoonInProcess`.
 *
 * ## Limits
 *
 * - Pure over the record; it does not spawn or probe the sidecar.
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route spawns the Cocoon extension-host sidecar. */
export default (Record: RouteRecord): boolean => {
	return (
		Record.ExtensionHost === "CocoonNode" ||
		Record.ExtensionHost === "CocoonInProcess"
	);
};
