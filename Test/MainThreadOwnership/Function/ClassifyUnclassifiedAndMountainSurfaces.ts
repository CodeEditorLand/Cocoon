/**
 * # Cocoon/Test/MainThreadOwnership/Function/ClassifyUnclassifiedAndMountainSurfaces.ts: test body classifying non-upstream methods as Unclassified and non-MainThread surfaces as Mountain.
 *
 * @module Test/MainThreadOwnership/Function/ClassifyUnclassifiedAndMountainSurfaces
 */

import { expect } from "vitest";

import ShouldRelayExtHostFrame from "../../../Source/Protocol/Ownership/ExtHostFrameOwnership.js";

import {
	LookupMainThreadOwnership,
	ShouldForwardToMountain,
	ShouldRelayToRenderer,
} from "../../../Source/Protocol/Ownership/SurfaceDescriptorOwnership.js";

import RequestFrame from "./RequestFrame.js";

/** Assert unknown MainThread methods are Unclassified stock-only and non-MainThread surfaces forward. */
export default (): void => {
	for (const Name of [
		"$provideHover",

		"$provideCompletionItems",

		"$prepareCallHierarchy",
	]) {
		const Decision = LookupMainThreadOwnership(
			"ExtHostRPC/MainThreadLanguageFeaturesShape",

			Name,
		);

		// Not declared in upstream MainThread rows: explicit Unclassified,
		// stock-only raw relay with no Mountain forwarding (mutual exclusion).
		expect(Decision.Owner).toBe("Unclassified");

		expect(Decision.Classification).toBe("Unclassified");

		expect(Decision.RawRelay).toBe(true);

		expect(Decision.MountainForward).toBe(false);

		expect(Decision.SideEffect).toBe("StockOnly");

		expect(Decision.StockReply).toBe("None");

		expect(Decision.MountainReply).toBe("None");

		expect(Decision.RequiresReplyRouting).toBe(false);

		expect(ShouldRelayToRenderer(Decision)).toBe(true);

		expect(ShouldForwardToMountain(Decision)).toBe(false);

		expect(LookupMainThreadOwnership(undefined, Name).Owner).toBe(
			"Unclassified",
		);

		expect(
			ShouldRelayExtHostFrame(RequestFrame(Name, [1, {}, {}])),
		).toBe(true);
	}

	// Non-MainThread surfaces always forward to Mountain.
	const NonMainThread = LookupMainThreadOwnership(
		"ExtHostRPC/ExtHostLanguageFeaturesShape",

		"$provideHover",
	);

	expect(NonMainThread.Owner).toBe("Mountain");

	expect(NonMainThread.Classification).toBe("NonMainThreadSurface");

	expect(NonMainThread.SideEffect).toBe("MountainOnly");

	expect(ShouldRelayToRenderer(NonMainThread)).toBe(false);

	expect(ShouldForwardToMountain(NonMainThread)).toBe(true);
};
