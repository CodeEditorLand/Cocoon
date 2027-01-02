/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertCustomEditorRoutes.ts: asserts the custom-editor shim routes select ExtHostCustomEditors handlers.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertCustomEditorRoutes
 */

import { expect } from "vitest";

import ReverseNotifications from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseNotifications.js";

import ReverseRequests from "../../../../../Source/Protocol/Reverse/Route/Value/ReverseRequests.js";

import RouteProxyOf from "../../RouteProxyOf.js";

import ShapeOf from "../../ShapeOf.js";

/** Assert the custom-editor shim routes select ExtHostCustomEditors handlers. */
export default (): void => {
	expect(
		ShapeOf(
			ReverseRequests["ExtHostCustomEditors$onSaveCustomDocument"],

			{},
		),
	).toBe("ExtHostCustomEditors");

	expect(
		RouteProxyOf(
			ReverseRequests["ExtHostCustomEditors$onSaveCustomDocument"],

			{},
		),
	).toBe("$onSave");

	expect(
		ShapeOf(
			ReverseNotifications[
				"ExtHostCustomEditors$resolveCustomEditor"
			],

			{},
		),
	).toBe("ExtHostCustomEditors");

	expect(
		RouteProxyOf(
			ReverseNotifications[
				"ExtHostCustomEditors$resolveCustomEditor"
			],

			{},
		),
	).toBe("$resolveCustomEditor");
};
