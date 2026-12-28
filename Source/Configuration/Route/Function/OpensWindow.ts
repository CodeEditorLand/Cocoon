/**
 * # Cocoon/Source/Configuration/Route/Function/OpensWindow.ts: whether the route opens a Tauri window.
 *
 * @module Configuration/Route/Function/OpensWindow
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route opens a Tauri workbench window (`Shell=Tauri`, workbench not None). */
export default (Record: RouteRecord): boolean => {

	return Record.Shell === "Tauri" && Record.Workbench !== "None";
};
