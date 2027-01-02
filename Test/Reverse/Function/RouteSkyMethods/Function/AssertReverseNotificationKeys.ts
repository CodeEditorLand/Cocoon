/**
 * # Cocoon/Test/Reverse/Function/RouteSkyMethods/Function/AssertReverseNotificationKeys.ts: asserts ReverseRegistry.Notifications holds every expected Sky notification route key.
 *
 * @module Test/Reverse/Function/RouteSkyMethods/Function/AssertReverseNotificationKeys
 */

import { expect } from "vitest";

import ReverseRegistry from "../../../../../Source/Protocol/Reverse/Core/Registry/Value/ReverseRegistry.js";

import ReverseNotificationKeys from "../Value/ReverseNotificationKeys.js";

/** Assert ReverseRegistry.Notifications holds every expected Sky notification route key. */
export default (): void => {
	expect(Object.keys(ReverseRegistry.Notifications).sort()).toEqual(
		ReverseNotificationKeys,
	);
};
