/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertWebviewDeserializeRoute.ts: asserts webview.deserialize selects ExtHostWebviewPanels.$deserializeWebviewPanel.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertWebviewDeserializeRoute
 */

import { expect } from "vitest";

import ReverseRequests from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseRequests.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert webview.deserialize selects ExtHostWebviewPanels.$deserializeWebviewPanel. */
export default (): void => {
	expect(ShapeOf(ReverseRequests["webview.deserialize"], {})).toBe(
		"ExtHostWebviewPanels",
	);

	expect(RouteProxyOf(ReverseRequests["webview.deserialize"], {})).toBe(
		"$deserializeWebviewPanel",
	);
};
