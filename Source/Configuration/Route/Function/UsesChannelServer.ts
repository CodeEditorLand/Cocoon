/**
 * # Cocoon/Source/Configuration/Route/Function/UsesChannelServer.ts: whether the route serves the ChannelServer over Tauri IPC.
 *
 * @module Configuration/Route/Function/UsesChannelServer
 *
 * ## Contract
 *
 * - `Fn(Record: RouteRecord) -> boolean`: `true` when `Transport` is
 *   `TauriChannel` or `TauriIPC` and `Workbench !== "Sky"`.
 *
 * ## Limits
 *
 * - Pure over the record; it does not start the ChannelServer.
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route serves the vanilla ChannelServer over Tauri IPC (R5). */
export default (Record: RouteRecord): boolean => {
	return (
		(Record.Transport === "TauriChannel" ||
			Record.Transport === "TauriIPC") &&
		Record.Workbench !== "Sky"
	);
};
