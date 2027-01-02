/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertExtensionServiceRoutes.ts: asserts $activateByEvent and $deltaExtensions select ExtHostExtensionService routes.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertExtensionServiceRoutes
 */

import { expect } from "vitest";

import ReverseRequests from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseRequests.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert $activateByEvent and $deltaExtensions select ExtHostExtensionService routes. */
export default (): void => {
	expect(ShapeOf(ReverseRequests["$activateByEvent"], {})).toBe(
		"ExtHostExtensionService",
	);

	expect(RouteProxyOf(ReverseRequests["$activateByEvent"], {})).toBe(
		"$activateByEvent",
	);

	expect(ShapeOf(ReverseRequests["$deltaExtensions"], {})).toBe(
		"ExtHostExtensionService",
	);

	expect(RouteProxyOf(ReverseRequests["$deltaExtensions"], {})).toBe(
		"$deltaExtensions",
	);
};
