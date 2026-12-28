/**
 * # Cocoon/Source/Configuration/Route/Function/EmbeddedBranch.ts: whether the route loads the embedded asset protocol.
 *
 * @module Configuration/Route/Function/EmbeddedBranch
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route loads the embedded Tauri asset protocol (`Workbench=Embedded`). */
export default (Record: RouteRecord): boolean => {

	return Record.Workbench === "Embedded";
};
