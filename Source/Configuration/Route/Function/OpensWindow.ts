/**
 * # Cocoon/Source/Configuration/Route/Function/OpensWindow.ts: whether the route opens a Tauri window.
 *
 * @module Configuration/Route/Function/OpensWindow
 *
 * ## Contract
 *
 * - `Fn(Record: RouteRecord) -> boolean`: `true` when `Shell === "Tauri"` and
 *   `Workbench !== "None"`.
 *
 * ## Limits
 *
 * - Pure over the record; it does not create or inspect a window.
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route opens a Tauri workbench window (`Shell=Tauri`, workbench not None). */
export default (Record: RouteRecord): boolean => {
	return Record.Shell === "Tauri" && Record.Workbench !== "None";
};
