/**
 * # Cocoon/Source/Protocol/Reverse/Workbench/State/WorkbenchCallbackAliases.ts: derive workbench callback aliases from generated reverse route rows.
 *
 * @module Protocol/Reverse/Workbench/State/WorkbenchCallbackAliases
 *
 * ## Contract
 *
 * - Installs the alias keys for the workbench callback route tables from the
 *   generated `ReverseRoutes` manifest (`Protocol/Generated/ReverseRoutes.ts`,
 *   Maintain Codegen Reverse from the Rest protocol facts + authored policy):
 *   when a generated row's `Key` differs from its canonical `Shape + Proxy`
 *   route key and that canonical key is registered in the matching
 *   `WorkbenchCallbackNotificationRoutes` / `WorkbenchCallbackRequestRoutes`
 *   table, the alias key is bound to the same handler. No hand alias table is
 *   maintained here.
 * - Runs on module load; `ReverseRequests`/`ReverseNotifications` import this
 *   module before spreading the workbench callback tables.
 *
 * ## Limits
 *
 * - Derives only from the checked-in generated manifest; regenerating
 *   `ReverseRoutes` updates aliases automatically. Only keys whose canonical
 *   route is present in the workbench callback tables are aliased.
 */

import { ReverseRoutes } from "../../../Generated/ReverseRoutes.js";

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import WorkbenchCallbackNotificationRoutes from "../Route/WorkbenchCallbackNotificationRoutes.js";

import WorkbenchCallbackRequestRoutes from "../Route/WorkbenchCallbackRequestRoutes.js";

type CallbackTable = Record<string, ReverseRoute>;

const Tables: ReadonlyArray<[CallbackTable, "Notification" | "Request"]> = [
	[WorkbenchCallbackNotificationRoutes, "Notification"],

	[WorkbenchCallbackRequestRoutes, "Request"],
];

for (const [Table, Kind] of Tables) {
	for (const Row of ReverseRoutes) {
		if (Row.Kind !== Kind) continue;

		const Canonical = `${Row.Shape}${Row.Proxy}`;

		if (Row.Key === Canonical || Table[Row.Key] !== undefined) continue;

		const Route = Table[Canonical];

		if (Route !== undefined) Table[Row.Key] = Route;
	}
}

export default Tables;
