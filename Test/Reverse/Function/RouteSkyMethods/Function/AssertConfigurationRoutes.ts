/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertConfigurationRoutes.ts: asserts configuration.changed and configuration.change select ExtHostConfiguration.$acceptConfigurationChanged.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertConfigurationRoutes
 */

import { expect } from "vitest";

import ReverseNotifications from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseNotifications.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert configuration.changed and configuration.change select ExtHostConfiguration.$acceptConfigurationChanged. */
export default (): void => {
	expect(ShapeOf(ReverseNotifications["configuration.changed"], {})).toBe(
		"ExtHostConfiguration",
	);

	expect(
		RouteProxyOf(ReverseNotifications["configuration.changed"], {}),
	).toBe("$acceptConfigurationChanged");

	expect(ShapeOf(ReverseNotifications["configuration.change"], {})).toBe(
		"ExtHostConfiguration",
	);

	expect(
		RouteProxyOf(ReverseNotifications["configuration.change"], {}),
	).toBe("$acceptConfigurationChanged");
};
