/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertWorkspaceDeltaRoute.ts: asserts $deltaWorkSpaceFolders selects ExtHostWorkspace.$acceptWorkspaceData.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertWorkspaceDeltaRoute
 */

import { expect } from "vitest";

import ReverseNotifications from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseNotifications.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert $deltaWorkSpaceFolders selects ExtHostWorkspace.$acceptWorkspaceData. */
export default (): void => {
	expect(
		ShapeOf(ReverseNotifications["$deltaWorkSpaceFolders"], {}),
	).toBe("ExtHostWorkspace");

	expect(
		RouteProxyOf(ReverseNotifications["$deltaWorkSpaceFolders"], {}),
	).toBe("$acceptWorkspaceData");
};
