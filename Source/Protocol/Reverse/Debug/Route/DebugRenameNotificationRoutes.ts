/**
 * # Cocoon/Source/Protocol/Reverse/Debug/Route/DebugRenameNotificationRoutes.ts: DebugRenameNotificationRoutes.
 *
 * @module Protocol/Reverse/Debug/Route/DebugRenameNotificationRoutes
 */

import type ReverseRoute from "../../Contract/Interface/ReverseRoute.js";

import CallRoute from "../../Core/Dispatch/Function/CallRoute.js";

import DebugRenameOf from "../Function/DebugRenameOf.js";

/** Debug session rename notification routes. */

const DebugRenameNotificationRoutes: Record<string, ReverseRoute> = {

	$acceptDebugSessionNameChanged: CallRoute(
		"Notification",

		"ExtHostDebugService",

		"$acceptDebugSessionNameChanged",

		(Payload: any) => {
			const Rename = DebugRenameOf(
				Payload,

				"$acceptDebugSessionNameChanged",
			);

			return [Rename.Session, Rename.Name];
		},
	),

	ExtHostDebugService$acceptDebugSessionNameChanged: CallRoute(
		"Notification",

		"ExtHostDebugService",

		"$acceptDebugSessionNameChanged",

		(Payload: any) => {
			const Rename = DebugRenameOf(
				Payload,

				"ExtHostDebugService$acceptDebugSessionNameChanged",
			);

			return [Rename.Session, Rename.Name];
		},
	),
};

export default DebugRenameNotificationRoutes;
