/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertTreeRoutes.ts: asserts tree release, drag and drop routes select ExtHostTreeViews handlers.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertTreeRoutes
 */

import { expect } from "vitest";

import ReverseNotifications from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseNotifications.js";

import ReverseRequests from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseRequests.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert tree release, drag and drop routes select ExtHostTreeViews handlers. */
export default (): void => {
	expect(
		ShapeOf(ReverseNotifications["tree.releaseDragOperation"], {}),
	).toBe("ExtHostTreeViews");

	expect(
		RouteProxyOf(ReverseNotifications["tree.releaseDragOperation"], {}),
	).toBe("$releaseDragOperation");

	expect(ShapeOf(ReverseRequests["tree.handleDrag"], {})).toBe(
		"ExtHostTreeViews",
	);

	expect(RouteProxyOf(ReverseRequests["tree.handleDrag"], {})).toBe(
		"$handleDrag",
	);

	expect(ShapeOf(ReverseRequests["tree.handleDrop"], {})).toBe(
		"ExtHostTreeViews",
	);

	expect(RouteProxyOf(ReverseRequests["tree.handleDrop"], {})).toBe(
		"$handleDrop",
	);
};
