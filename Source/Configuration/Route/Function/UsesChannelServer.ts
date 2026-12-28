/**
 * # Cocoon/Source/Configuration/Route/Function/UsesChannelServer.ts: whether the route serves the ChannelServer over Tauri IPC.
 *
 * @module Configuration/Route/Function/UsesChannelServer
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
