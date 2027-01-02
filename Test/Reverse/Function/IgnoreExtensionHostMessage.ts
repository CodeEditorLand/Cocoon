/**
 * # Cocoon/Test/Reverse/Function/IgnoreExtensionHostMessage.ts: test body proving extensionHostMessage is not mapped here.
 *
 * @module Test/Reverse/Function/IgnoreExtensionHostMessage
 */

import { expect } from "vitest";

import ReverseNotifications from "../../../Source/Protocol/Reverse/Route/Value/ReverseNotifications.js";

import ReverseRequests from "../../../Source/Protocol/Reverse/Route/Value/ReverseRequests.js";

/** Assert extensionHostMessage stays unmapped in both reverse tables. */
export default (): void => {
	expect(ReverseNotifications["extensionHostMessage"]).toBeUndefined();

	expect(ReverseRequests["extensionHostMessage"]).toBeUndefined();
};
