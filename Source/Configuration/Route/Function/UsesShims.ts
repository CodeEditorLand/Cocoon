/**
 * # Cocoon/Source/Configuration/Route/Function/UsesShims.ts: whether the route uses the Wind/Sky shims.
 *
 * @module Configuration/Route/Function/UsesShims
 *
 * ## Contract
 *
 * - `Fn(Record: RouteRecord) -> boolean`: `true` when `Workbench` is
 *   `Static`, `Sky`, `Bundled` or `Embedded`.
 *
 * ## Limits
 *
 * - Pure over the record; it does not install the shims.
 */

import type RouteRecord from "../Interface/RouteRecord.js";

/** Whether the route uses the Wind/Sky shims (static/bundled/sky/embedded). */
export default (Record: RouteRecord): boolean => {
	return ["Static", "Sky", "Bundled", "Embedded"].includes(Record.Workbench);
};
