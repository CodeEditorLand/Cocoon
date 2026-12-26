/**
 * # Cocoon/Source/Configuration/Route/Function/UsesShims.ts: whether the route uses the Wind/Sky shims.
 *
 * @module Configuration/Route/Function/UsesShims
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route uses the Wind/Sky shims (static/bundled/sky/embedded). */
export default (Record: RouteRecord): boolean => {

	return ["Static", "Sky", "Bundled", "Embedded"].includes(Record.Workbench);
};
