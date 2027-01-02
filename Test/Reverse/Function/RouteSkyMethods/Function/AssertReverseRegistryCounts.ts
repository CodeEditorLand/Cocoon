/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertReverseRegistryCounts.ts: asserts both reverse table sizes and their distinct key union.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertReverseRegistryCounts
 */

import { expect } from "vitest";

import ReverseRegistry from "../../../../../Source/Protocol/Reverse/Core/Registry/Value/ReverseRegistry.js";

/** Assert both reverse table sizes and their distinct key union. */
export default (): void => {
	expect(
		Object.keys(ReverseRegistry.Notifications).length,

		"notification keys",
	).toBe(349);

	expect(
		Object.keys(ReverseRegistry.Requests).length,

		"request keys",
	).toBe(345);

	expect(
		new Set([
			...Object.keys(ReverseRegistry.Notifications),

			...Object.keys(ReverseRegistry.Requests),
		]).size,

		"distinct reverse keys",
	).toBe(690);
};
