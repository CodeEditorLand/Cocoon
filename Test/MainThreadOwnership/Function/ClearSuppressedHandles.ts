/**
 * # Cocoon/Test/MainThreadOwnership/Function/ClearSuppressedHandles.ts: test body proving resetting suppressed Mountain handles keeps a StockRenderer unregister relayed.
 *
 * @module Test/MainThreadOwnership/Function/ClearSuppressedHandles
 */

import { expect } from "vitest";

import ShouldRelayExtHostFrame, {
	ResetSuppressedExtHostHandles,
} from "../../../Source/Protocol/Ownership/ExtHostFrameOwnership.js";

import RequestFrame from "./RequestFrame.js";

/** Assert a StockRenderer unregister for a handle never suppressed stays relayed after reset. */
export default (): void => {
	ResetSuppressedExtHostHandles();

	// A StockRenderer unregister for a handle never suppressed stays relayed.
	expect(
		ShouldRelayExtHostFrame(RequestFrame("$unregister", [99], 1, 30)),
	).toBe(true);
};
