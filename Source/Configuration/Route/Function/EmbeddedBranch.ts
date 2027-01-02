/**
 * # Cocoon/Source/Configuration/Route/Function/EmbeddedBranch.ts: whether the route loads the embedded asset protocol.
 *
 * @module Configuration/Route/Function/EmbeddedBranch
 *
 * ## Contract
 *
 * - `Fn(Record: RouteRecord) -> boolean`: `true` when `Record.Workbench ===
 *   "Embedded"`, else `false`.
 *
 * ## Limits
 *
 * - Pure over the record; it does not touch Tauri or the asset protocol.
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route loads the embedded Tauri asset protocol (`Workbench=Embedded`). */
export default (Record: RouteRecord): boolean => {
	return Record.Workbench === "Embedded";
};
