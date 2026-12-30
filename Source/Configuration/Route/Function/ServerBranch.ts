/**
 * # Cocoon/Source/Configuration/Route/Function/ServerBranch.ts: whether the route launches the Node server.
 *
 * @module Configuration/Route/Function/ServerBranch
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route launches the vanilla Node server (`Workbench=Server`). */
export default (Record: RouteRecord): boolean => {

	return Record.Workbench === "Server";
};
