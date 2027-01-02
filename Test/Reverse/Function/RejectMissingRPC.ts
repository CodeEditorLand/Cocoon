/**
 * # Cocoon/Test/Reverse/Function/RejectMissingRPC.ts: negative control proving CreateReverse rejects a missing RPC.
 *
 * @module Test/Reverse/Function/RejectMissingRPC
 */

import { expect } from "vitest";

import CreateReverse from "../../../Source/Protocol/Reverse/Core/Dispatch/Function/CreateReverse.js";

import ExtHostContext from "../Value/ExtHostContext.js";

/** Assert CreateReverse rejects a missing RPC with RPC:Unavailable. */
export default (): void => {
	expect(() => CreateReverse(undefined, ExtHostContext)).toThrowError(
		"Cocoon:Reverse:RPC:Unavailable",
	);
};
