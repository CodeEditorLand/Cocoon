/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertDebugFocusRoute.ts: asserts debug.focusStackFrame selects ExtHostDebugService.$acceptStackFrameFocus.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertDebugFocusRoute
 */

import { expect } from "vitest";

import ReverseRequests from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseRequests.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert debug.focusStackFrame selects ExtHostDebugService.$acceptStackFrameFocus. */
export default (): void => {
	expect(ShapeOf(ReverseRequests["debug.focusStackFrame"], {})).toBe(
		"ExtHostDebugService",
	);

	expect(RouteProxyOf(ReverseRequests["debug.focusStackFrame"], {})).toBe(
		"$acceptStackFrameFocus",
	);
};
