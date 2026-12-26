/**
 * # Cocoon/Source/Configuration/Route/Function/UsesLocalhost.ts: whether the route needs Mountain's localhost plugin.
 *
 * @module Configuration/Route/Function/UsesLocalhost
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route needs Mountain's localhost HTTP plugin (`Shell=Tauri` with Static/Sky/Bundled workbench). */
export default (Record: RouteRecord): boolean => {

	return (
		Record.Shell === "Tauri" &&
		["Static", "Sky", "Bundled"].includes(Record.Workbench)
	);
};
