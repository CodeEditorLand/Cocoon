/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertProgressRoute.ts: asserts progress.cancel selects ExtHostProgress.$acceptProgressCanceled.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertProgressRoute
 */

import { expect } from "vitest";

import ReverseNotifications from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseNotifications.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert progress.cancel selects ExtHostProgress.$acceptProgressCanceled. */
export default (): void => {
	expect(
		ShapeOf(ReverseNotifications["progress.cancel"], {}),

		"progress.cancel shape",
	).toBe("ExtHostProgress");

	expect(
		RouteProxyOf(ReverseNotifications["progress.cancel"], {}),

		"progress.cancel method",
	).toBe("$acceptProgressCanceled");
};
